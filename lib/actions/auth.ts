"use server";

import { redirect } from "next/navigation";
import { loginSchema, registerSchema } from "@/lib/validations/auth";
import { getLoginClient, getAccountClient } from "@/lib/api/client";
import { createSession, deleteSession } from "@/lib/session";
import {
  LoginResultType,
  RegisterDto,
  UserLoginInfo,
  RemoteServiceErrorResponse,
} from "@/services/generated/AnnouncementsAPI";
import type { AuthFormState } from "@/lib/types/announcement";

export async function loginAction(
  prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const rawData = {
    userNameOrEmailAddress: formData.get("userNameOrEmailAddress") as string,
    password: formData.get("password") as string,
    rememberMe: formData.get("rememberMe") === "true",
  };

  // Validate with Zod
  const parsed = loginSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  // Call API
  const loginClient = getLoginClient();
  const loginInfo = new UserLoginInfo();
  loginInfo.userNameOrEmailAddress = parsed.data.userNameOrEmailAddress;
  loginInfo.password = parsed.data.password;
  loginInfo.rememberMe = parsed.data.rememberMe;

  let result;
  try {
    result = await loginClient.login(loginInfo);
  } catch (error: unknown) {
    // Network errors (no response from server)
    if (isNetworkError(error)) {
      return { message: "Could not connect to server" };
    }
    // Domain errors (400 from API)
    if (error instanceof RemoteServiceErrorResponse) {
      return {
        message: error.error?.message || "Login failed",
      };
    }
    return { message: "Could not connect to server" };
  }

  // Check login result
  if (result.result !== LoginResultType._1) {
    return {
      message: result.description || "Login failed",
    };
  }

  // Success: create session and redirect
  await createSession(parsed.data.userNameOrEmailAddress);
  redirect("/dashboard");
}

export async function registerAction(
  prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const rawData = {
    userName: formData.get("userName") as string,
    emailAddress: formData.get("emailAddress") as string,
    password: formData.get("password") as string,
    appName: formData.get("appName") as string,
  };

  // Validate with Zod
  const parsed = registerSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      _formData: rawData,
    };
  }

  // Call API
  const accountClient = getAccountClient();
  const registerDto = new RegisterDto();
  registerDto.userName = parsed.data.userName;
  registerDto.emailAddress = parsed.data.emailAddress;
  registerDto.password = parsed.data.password;
  registerDto.appName = parsed.data.appName;

  try {
    await accountClient.register(registerDto);
  } catch (error: unknown) {
    // Network errors (no response from server)
    if (isNetworkError(error)) {
      return { message: "Could not connect to server", _formData: rawData };
    }
    // Domain errors (400 from API)
    if (error instanceof RemoteServiceErrorResponse) {
      return {
        message: error.error?.message || "Registration failed",
        _formData: rawData,
      };
    }
    return { message: "Could not connect to server", _formData: rawData };
  }

  // Success: redirect to login
  redirect("/login");
}

export async function logoutAction(): Promise<void> {
  const loginClient = getLoginClient();

  try {
    await loginClient.logout();
  } catch {
    // Ignore errors — always clear session regardless
  }

  await deleteSession();
  redirect("/login");
}

/**
 * Checks whether an error is a network-level error (no response received).
 * This occurs when the server is unreachable or the connection times out.
 */
function isNetworkError(error: unknown): boolean {
  if (error && typeof error === "object" && "isAxiosError" in error) {
    const axiosError = error as { isAxiosError: boolean; response?: unknown };
    return axiosError.isAxiosError && !axiosError.response;
  }
  return false;
}
