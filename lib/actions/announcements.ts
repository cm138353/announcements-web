"use server";

import { redirect } from "next/navigation";
import {
  announcementSchema,
  updateAnnouncementSchema,
} from "@/lib/validations/announcement";
import type { UpdateAnnouncementFormValues } from "@/lib/validations/announcement";
import { getAnnouncementClient } from "@/lib/api/client";
import { getSession, deleteSession } from "@/lib/session";
import {
  CreateAnnouncementDto,
  UpdateAnnouncementDto,
  AnnouncementDto,
  RemoteServiceErrorResponse,
  ApiException,
} from "@/services/generated/AnnouncementsAPI";
import type { AnnouncementFormState } from "@/lib/types/announcement";

/**
 * Converts an AnnouncementDto class instance to a plain object
 * that can be serialized across the server/client boundary.
 */
function toPlainObject(dto: AnnouncementDto): AnnouncementDto {
  return JSON.parse(JSON.stringify(dto)) as AnnouncementDto;
}

export async function generateAction(
  _prevState: AnnouncementFormState,
  formData: FormData
): Promise<AnnouncementFormState> {
  const rawData = {
    title: formData.get("title") as string,
    eventType: formData.get("eventType") as string,
    tone: formData.get("tone") as string,
    eventDate: formData.get("eventDate") as string,
    roughNotes: formData.get("roughNotes") as string,
  };

  // Validate with Zod
  const parsed = announcementSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      _formData: rawData,
    };
  }

  // Get session token
  const session = await getSession();
  if (!session) {
    redirect("/login?expired=true");
  }

  // Build DTO
  const createDto = new CreateAnnouncementDto();
  createDto.title = parsed.data.title;
  createDto.eventType = parsed.data.eventType;
  createDto.tone = parsed.data.tone;
  createDto.eventDate = parsed.data.eventDate;
  createDto.roughNotes = parsed.data.roughNotes || undefined;

  // Call API
  try {
    const client = getAnnouncementClient(session.accessToken);
    const result = await client.generate(createDto);
    return { data: toPlainObject(result) };
  } catch (error: unknown) {
    // Re-throw Next.js internal errors (e.g. redirect)
    if (error && typeof error === "object" && "digest" in error) {
      throw error;
    }
    if (isAuthError(error)) {
      await deleteSession();
      redirect("/login?expired=true");
    }
    if (error instanceof RemoteServiceErrorResponse) {
      return { message: error.error?.message || "Generation failed", _formData: rawData };
    }
    if (isNetworkError(error)) {
      return { message: "Could not connect to server", _formData: rawData };
    }
    if (ApiException.isApiException(error)) {
      return { message: error.message || "Generation failed", _formData: rawData };
    }
    return { message: "Something went wrong. Please try again.", _formData: rawData };
  }
}

export async function publishAction(
  announcementId: string
): Promise<{ success: boolean; message?: string }> {
  // Get session token
  const session = await getSession();
  if (!session) {
    redirect("/login?expired=true");
  }

  // Set up timeout with AbortController (30s)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const client = getAnnouncementClient(session.accessToken);
    await client.publish(announcementId, controller.signal);
    return { success: true };
  } catch (error: unknown) {
    // Re-throw Next.js internal errors (e.g. redirect)
    if (error && typeof error === "object" && "digest" in error) {
      throw error;
    }
    // Check for timeout (AbortError)
    if (isAbortError(error)) {
      return { success: false, message: "Request timed out. Please try again." };
    }
    if (isAuthError(error)) {
      await deleteSession();
      redirect("/login?expired=true");
    }
    if (error instanceof RemoteServiceErrorResponse) {
      return { success: false, message: error.error?.message || "Publishing failed" };
    }
    if (isNetworkError(error)) {
      return { success: false, message: "Could not connect to server" };
    }
    if (ApiException.isApiException(error)) {
      return { success: false, message: error.message || "Publishing failed" };
    }
    return { success: false, message: "Something went wrong. Please try again." };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function deleteAnnouncementAction(
  id: string
): Promise<{ success: boolean; message?: string }> {
  // Get session token
  const session = await getSession();
  if (!session) {
    redirect("/login?expired=true");
  }

  try {
    const client = getAnnouncementClient(session.accessToken);
    await client.announcementDELETE(id);
    return { success: true };
  } catch (error: unknown) {
    // Re-throw Next.js internal errors (e.g. redirect)
    if (error && typeof error === "object" && "digest" in error) {
      throw error;
    }
    if (isAuthError(error)) {
      await deleteSession();
      redirect("/login?expired=true");
    }
    if (error instanceof RemoteServiceErrorResponse) {
      return { success: false, message: error.error?.message || "Deletion failed" };
    }
    if (isNetworkError(error)) {
      return { success: false, message: "Could not connect to server" };
    }
    if (ApiException.isApiException(error)) {
      return { success: false, message: error.message || "Deletion failed" };
    }
    return { success: false, message: "Something went wrong. Please try again." };
  }
}

export async function updateAnnouncementAction(
  id: string,
  data: UpdateAnnouncementFormValues
): Promise<{ success: boolean; message?: string }> {
  // Validate input with Zod
  const parsed = updateAnnouncementSchema.safeParse(data);
  if (!parsed.success) {
    const firstError = Object.values(parsed.error.flatten().fieldErrors)[0];
    return { success: false, message: firstError?.[0] || "Validation failed" };
  }

  // Get session token
  const session = await getSession();
  if (!session) {
    redirect("/login?expired=true");
  }

  // Build DTO
  const updateDto = new UpdateAnnouncementDto();
  updateDto.title = parsed.data.title;
  updateDto.eventType = parsed.data.eventType;
  updateDto.tone = parsed.data.tone;
  updateDto.eventDate = parsed.data.eventDate;
  updateDto.roughNotes = parsed.data.roughNotes || undefined;
  updateDto.discordContent = parsed.data.discordContent || undefined;
  updateDto.clanMailContent = parsed.data.clanMailContent || undefined;
  updateDto.clanChatContent = parsed.data.clanChatContent || undefined;

  try {
    const client = getAnnouncementClient(session.accessToken);
    await client.announcementPUT(id, updateDto);
    return { success: true };
  } catch (error: unknown) {
    // Re-throw Next.js internal errors (e.g. redirect)
    if (error && typeof error === "object" && "digest" in error) {
      throw error;
    }
    if (isAuthError(error)) {
      await deleteSession();
      redirect("/login?expired=true");
    }
    if (error instanceof RemoteServiceErrorResponse) {
      return { success: false, message: error.error?.message || "Save failed" };
    }
    if (isNetworkError(error)) {
      return { success: false, message: "Could not connect to server" };
    }
    if (ApiException.isApiException(error)) {
      return { success: false, message: error.message || "Save failed" };
    }
    return { success: false, message: "Something went wrong. Please try again." };
  }
}

export async function fetchAnnouncementsAction(): Promise<{ data: AnnouncementDto[]; error?: string }> {
  // Get session token
  const session = await getSession();
  if (!session) {
    redirect("/login?expired=true");
  }

  try {
    const client = getAnnouncementClient(session.accessToken);
    const announcements = await client.announcementAll();

    // Sort by creationTime descending (newest first)
    const sorted = announcements.sort((a, b) => {
      const dateA = a.creationTime ? new Date(a.creationTime).getTime() : 0;
      const dateB = b.creationTime ? new Date(b.creationTime).getTime() : 0;
      return dateB - dateA;
    });

    return { data: sorted.map(toPlainObject) };
  } catch (error: unknown) {
    // Re-throw Next.js redirect errors — they must not be caught
    if (error && typeof error === "object" && "digest" in error) {
      throw error;
    }
    if (isAuthError(error)) {
      await deleteSession();
      redirect("/login?expired=true");
    }
    if (error instanceof RemoteServiceErrorResponse) {
      return { data: [], error: error.error?.message || "Failed to load announcements" };
    }
    if (isNetworkError(error)) {
      return { data: [], error: "Could not connect to server" };
    }
    if (ApiException.isApiException(error)) {
      return { data: [], error: error.message || "Failed to load announcements" };
    }
    return { data: [], error: "Something went wrong. Please try again." };
  }
}

export async function fetchAnnouncementAction(
  id: string
): Promise<AnnouncementDto | null> {
  // Get session token
  const session = await getSession();
  if (!session) {
    redirect("/login?expired=true");
  }

  try {
    const client = getAnnouncementClient(session.accessToken);
    const result = await client.announcementGET(id);
    return toPlainObject(result);
  } catch (error: unknown) {
    // Re-throw Next.js internal errors (e.g. redirect)
    if (error && typeof error === "object" && "digest" in error) {
      throw error;
    }
    if (isAuthError(error)) {
      await deleteSession();
      redirect("/login?expired=true");
    }
    return null;
  }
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

/**
 * Checks whether an error is an authentication/authorization error (401 or 403).
 */
function isAuthError(error: unknown): boolean {
  if (error instanceof RemoteServiceErrorResponse) {
    return false; // RemoteServiceErrorResponse doesn't carry status directly
  }
  if (ApiException.isApiException(error)) {
    return error.status === 401 || error.status === 403;
  }
  if (error && typeof error === "object" && "isAxiosError" in error) {
    const axiosError = error as {
      isAxiosError: boolean;
      response?: { status?: number };
    };
    if (axiosError.isAxiosError && axiosError.response) {
      return (
        axiosError.response.status === 401 || axiosError.response.status === 403
      );
    }
  }
  return false;
}

/**
 * Checks whether an error is an AbortError (request was aborted due to timeout).
 */
function isAbortError(error: unknown): boolean {
  if (error && typeof error === "object") {
    // Axios wraps abort errors
    if ("isAxiosError" in error) {
      const axiosError = error as { isAxiosError: boolean; code?: string };
      return axiosError.code === "ERR_CANCELED";
    }
    // Standard AbortError
    if (error instanceof Error && error.name === "AbortError") {
      return true;
    }
  }
  return false;
}
