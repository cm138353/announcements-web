"use server";

import { redirect } from "next/navigation";
import { announcementSchema } from "@/lib/validations/announcement";
import { getAnnouncementClient } from "@/lib/api/client";
import { getSession, deleteSession } from "@/lib/session";
import {
  CreateAnnouncementDto,
  PublishAnnouncementDto,
  AnnouncementDto,
  RemoteServiceErrorResponse,
  ApiException,
} from "@/services/generated/AnnouncementsAPI";
import type { AnnouncementFormState } from "@/lib/types/announcement";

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
    const client = getAnnouncementClient(session.sub);
    const result = await client.generate(createDto);
    return { data: result };
  } catch (error: unknown) {
    if (isAuthError(error)) {
      await deleteSession();
      redirect("/login?expired=true");
    }
    if (error instanceof RemoteServiceErrorResponse) {
      return { message: error.error?.message || "Generation failed" };
    }
    if (isNetworkError(error)) {
      return { message: "Could not connect to server" };
    }
    if (ApiException.isApiException(error)) {
      return { message: error.message || "Generation failed" };
    }
    return { message: "Something went wrong. Please try again." };
  }
}

export async function publishAction(
  announcementId: string,
  channelId: string
): Promise<{ success: boolean; message?: string }> {
  // Get session token
  const session = await getSession();
  if (!session) {
    redirect("/login?expired=true");
  }

  // Build DTO
  const publishDto = new PublishAnnouncementDto();
  publishDto.channelId = channelId;

  // Set up timeout with AbortController (30s)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const client = getAnnouncementClient(session.sub);
    await client.publish(announcementId, publishDto, controller.signal);
    return { success: true };
  } catch (error: unknown) {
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

export async function fetchAnnouncementsAction(): Promise<AnnouncementDto[]> {
  // Get session token
  const session = await getSession();
  if (!session) {
    redirect("/login?expired=true");
  }

  try {
    const client = getAnnouncementClient(session.sub);
    const announcements = await client.announcementAll();

    // Sort by eventDate descending (most recent first)
    return announcements.sort((a, b) => {
      const dateA = a.eventDate ? new Date(a.eventDate).getTime() : 0;
      const dateB = b.eventDate ? new Date(b.eventDate).getTime() : 0;
      return dateB - dateA;
    });
  } catch (error: unknown) {
    if (isAuthError(error)) {
      await deleteSession();
      redirect("/login?expired=true");
    }
    return [];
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
    const client = getAnnouncementClient(session.sub);
    return await client.announcement(id);
  } catch (error: unknown) {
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
