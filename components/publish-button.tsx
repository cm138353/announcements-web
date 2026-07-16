"use client";

import { useState } from "react";
import Link from "next/link";
import { publishAction } from "@/lib/actions/announcements";

interface PublishButtonProps {
  announcementId: string;
  onStatusChange?: (status: string) => void;
}

/**
 * Checks whether an error message indicates a Discord configuration issue.
 */
function isDiscordConfigError(message: string): boolean {
  const keywords = [
    "discord",
    "channel",
    "server",
    "guild",
    "not configured",
    "configuration",
  ];
  return keywords.some((kw) => message.toLowerCase().includes(kw));
}

export function PublishButton({
  announcementId,
  onStatusChange,
}: PublishButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDiscordError, setIsDiscordError] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handlePublish() {
    setLoading(true);
    setError(null);
    setIsDiscordError(false);

    try {
      const result = await publishAction(announcementId);

      if (result.success) {
        setSuccess(true);
        onStatusChange?.("Published");
      } else {
        const message = result.message || "Publishing failed. Please try again.";
        const discordError = isDiscordConfigError(message);
        setError(message);
        setIsDiscordError(discordError);
      }
    } catch {
      setError("Something went wrong. Please try again.");
      setIsDiscordError(false);
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="flex items-center gap-2 rounded-md bg-green-50 px-4 py-2 text-green-700">
        <svg
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M5 13l4 4L19 7"
          />
        </svg>
        <span>Published successfully!</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={handlePublish}
        disabled={loading}
        className="inline-flex items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        aria-label="Publish announcement to Discord"
      >
        {loading && (
          <svg
            className="h-4 w-4 animate-spin"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {loading ? "Publishing..." : "Publish"}
      </button>

      {error && (
        <div className="text-sm text-red-600" role="alert">
          <p>{error}</p>
          {isDiscordError && (
            <Link
              href="/settings/discord"
              className="mt-1 inline-block font-medium text-indigo-600 underline hover:text-indigo-800"
            >
              Configure Discord Settings
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
