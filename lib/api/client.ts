import axios from "axios";
import type { AxiosInstance } from "axios";
import { redirect } from "next/navigation";
import {
  AnnouncementClient,
  DiscordClient,
  LoginClient,
  AccountClient,
} from "@/services/generated/AnnouncementsAPI";
import { deleteSession } from "@/lib/session";

const API_BASE_URL = process.env.API_BASE_URL || "";

/**
 * Creates an axios instance configured with authentication headers
 * and a response interceptor that handles 401/403 by clearing the
 * session and redirecting to the login page.
 */
function createAuthenticatedInstance(token?: string): AxiosInstance {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      if (
        axios.isAxiosError(error) &&
        (error.response?.status === 401 || error.response?.status === 403)
      ) {
        await deleteSession();
        redirect("/login?expired=true");
      }
      return Promise.reject(error);
    }
  );

  return instance;
}

/**
 * Creates an AnnouncementClient with authentication and session expiry handling.
 */
export function getAnnouncementClient(token?: string): AnnouncementClient {
  return new AnnouncementClient(
    API_BASE_URL,
    createAuthenticatedInstance(token)
  );
}

/**
 * Creates a DiscordClient with authentication and session expiry handling.
 */
export function getDiscordClient(token?: string): DiscordClient {
  return new DiscordClient(API_BASE_URL, createAuthenticatedInstance(token));
}

/**
 * Creates a LoginClient without authentication interceptors.
 */
export function getLoginClient(): LoginClient {
  return new LoginClient(
    API_BASE_URL,
    axios.create({ baseURL: API_BASE_URL, timeout: 30000 })
  );
}

/**
 * Creates an AccountClient without authentication interceptors.
 */
export function getAccountClient(): AccountClient {
  return new AccountClient(
    API_BASE_URL,
    axios.create({ baseURL: API_BASE_URL, timeout: 30000 })
  );
}
