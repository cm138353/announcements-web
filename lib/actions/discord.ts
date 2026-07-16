"use server";

import { redirect } from "next/navigation";
import { getDiscordClient } from "@/lib/api/client";
import { getSession, deleteSession } from "@/lib/session";
import {
  SaveDiscordConfigurationDto,
  DiscordGuildDto,
  DiscordChannelDto,
  RemoteServiceErrorResponse,
  ApiException,
} from "@/services/generated/AnnouncementsAPI";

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
    return false;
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
 * Gets the Discord OAuth connect URL for initiating the connection flow.
 */
export async function getDiscordConnectUrlAction(): Promise<
  | { success: true; url: string; state: string }
  | { success: false; message: string }
> {
  const session = await getSession();
  if (!session) {
    redirect("/login?expired=true");
  }

  try {
    const client = getDiscordClient(session.accessToken);
    const result = await client.connectUrl();
    return {
      success: true,
      url: result.url || "",
      state: result.state || "",
    };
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
      return {
        success: false,
        message: error.error?.message || "Failed to get Discord connect URL",
      };
    }
    if (isNetworkError(error)) {
      return { success: false, message: "Could not connect to server" };
    }
    if (ApiException.isApiException(error)) {
      return {
        success: false,
        message: error.message || "Failed to get Discord connect URL",
      };
    }
    return { success: false, message: "Something went wrong. Please try again." };
  }
}

/**
 * Fetches the list of Discord servers (guilds) for the connected user.
 */
export async function getDiscordServersAction(): Promise<
  | { success: true; servers: DiscordGuildDto[] }
  | { success: false; message: string }
> {
  const session = await getSession();
  if (!session) {
    redirect("/login?expired=true");
  }

  try {
    const client = getDiscordClient(session.accessToken);
    const servers = await client.servers();
    return { success: true, servers: servers.map(toPlainGuild) };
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
      return {
        success: false,
        message: error.error?.message || "Failed to load servers",
      };
    }
    if (isNetworkError(error)) {
      return { success: false, message: "Could not connect to server" };
    }
    if (ApiException.isApiException(error)) {
      return {
        success: false,
        message: error.message || "Failed to load servers",
      };
    }
    return { success: false, message: "Something went wrong. Please try again." };
  }
}

/**
 * Fetches the list of channels for a specific Discord server (guild).
 */
export async function getDiscordChannelsAction(
  guildId: string
): Promise<
  | { success: true; channels: DiscordChannelDto[] }
  | { success: false; message: string }
> {
  const session = await getSession();
  if (!session) {
    redirect("/login?expired=true");
  }

  try {
    const client = getDiscordClient(session.accessToken);
    const channels = await client.channels(guildId);
    return { success: true, channels: channels.map(toPlainChannel) };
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
      return {
        success: false,
        message: error.error?.message || "Failed to load channels",
      };
    }
    if (isNetworkError(error)) {
      return { success: false, message: "Could not connect to server" };
    }
    if (ApiException.isApiException(error)) {
      return {
        success: false,
        message: error.message || "Failed to load channels",
      };
    }
    return { success: false, message: "Something went wrong. Please try again." };
  }
}

/**
 * Saves the Discord configuration (selected server and channel) for publishing.
 */
export async function saveDiscordConfigAction(
  guildId: string,
  channelId: string
): Promise<{ success: true } | { success: false; message: string }> {
  const session = await getSession();
  if (!session) {
    redirect("/login?expired=true");
  }

  const dto = new SaveDiscordConfigurationDto();
  dto.guildId = guildId;
  dto.channelId = channelId;

  try {
    const client = getDiscordClient(session.accessToken);
    await client.saveConfiguration(dto);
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
      return {
        success: false,
        message: error.error?.message || "Failed to save configuration",
      };
    }
    if (isNetworkError(error)) {
      return { success: false, message: "Could not connect to server" };
    }
    if (ApiException.isApiException(error)) {
      return {
        success: false,
        message: error.message || "Failed to save configuration",
      };
    }
    return { success: false, message: "Something went wrong. Please try again." };
  }
}

/**
 * Converts a DiscordGuildDto class instance to a plain object
 * that can be serialized across the server/client boundary.
 */
function toPlainGuild(dto: DiscordGuildDto): DiscordGuildDto {
  return JSON.parse(JSON.stringify(dto)) as DiscordGuildDto;
}

/**
 * Converts a DiscordChannelDto class instance to a plain object
 * that can be serialized across the server/client boundary.
 */
function toPlainChannel(dto: DiscordChannelDto): DiscordChannelDto {
  return JSON.parse(JSON.stringify(dto)) as DiscordChannelDto;
}


/**
 * Fetches the current Discord configuration (saved server and channel).
 */
export async function getDiscordConfigurationAction(): Promise<
  | { success: true; isConnected: boolean; guildId?: string; channelId?: string }
  | { success: false; message: string }
> {
  const session = await getSession();
  if (!session) {
    redirect("/login?expired=true");
  }

  try {
    const client = getDiscordClient(session.accessToken);
    const config = await client.configuration();
    return {
      success: true,
      isConnected: config.isConnected ?? false,
      guildId: config.guildId ?? undefined,
      channelId: config.channelId ?? undefined,
    };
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
      return {
        success: false,
        message: error.error?.message || "Failed to load configuration",
      };
    }
    if (isNetworkError(error)) {
      return { success: false, message: "Could not connect to server" };
    }
    if (ApiException.isApiException(error)) {
      return {
        success: false,
        message: error.message || "Failed to load configuration",
      };
    }
    return { success: false, message: "Something went wrong. Please try again." };
  }
}
