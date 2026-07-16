"use server";

import { redirect } from "next/navigation";
import axios from "axios";
import { loginSchema, registerSchema } from "@/lib/validations/auth";
import { getLoginClient, getAccountClient } from "@/lib/api/client";
import { createSession, deleteSession } from "@/lib/session";
import {
  RegisterDto,
  RemoteServiceErrorResponse,
} from "@/services/generated/AnnouncementsAPI";
import type { AuthFormState } from "@/lib/types/announcement";

const API_BASE_URL = process.env.API_BASE_URL || "";
const CLIENT_ID = process.env.OIDC_CLIENT_ID || "";

/**
 * Calls the /connect/token endpoint to get an access token via password grant.
 */
async function getAccessToken(
  username: string,
  password: string
): Promise<{ access_token: string } | { error: string }> {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/connect/token`,
      new URLSearchParams({
        grant_type: "password",
        username,
        password,
        client_id: CLIENT_ID,
        scope: "openid profile email offline_access API",
      }).toString(),
      {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        timeout: 30000,
      }
    );
    return { access_token: response.data.access_token };
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      if (!error.response) {
        return { error: "Could not connect to server" };
      }
      const data = error.response.data;
      if (data?.error_description) {
        return { error: data.error_description };
      }
      if (data?.error) {
        return { error: data.error };
      }
      return { error: "Login failed" };
    }
    return { error: "Could not connect to server" };
  }
}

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

  // Get access token from /connect/token
  const tokenResult = await getAccessToken(
    parsed.data.userNameOrEmailAddress,
    rawData.password
  );
  if ("error" in tokenResult) {
    return { message: tokenResult.error };
  }

  // Success: create session with the access token and redirect
  await createSession(
    parsed.data.userNameOrEmailAddress,
    tokenResult.access_token
  );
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
 */
function isNetworkError(error: unknown): boolean {
  if (error && typeof error === "object" && "isAxiosError" in error) {
    const axiosError = error as { isAxiosError: boolean; response?: unknown };
    return axiosError.isAxiosError && !axiosError.response;
  }
  return false;
}
