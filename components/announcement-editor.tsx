"use client";

import { useState, useCallback } from "react";
import { updateAnnouncementAction } from "@/lib/actions/announcements";
import {
  EVENT_TYPE_LABELS,
  TONE_LABELS,
  STATUS_LABELS,
  CHAR_LIMITS,
} from "@/lib/types/announcement";
import { CharacterCounter } from "@/components/character-counter";

export interface AnnouncementEditorData {
  id?: string;
  title?: string;
  eventType?: number;
  eventDate?: string | Date;
  tone?: number;
  status?: number;
  roughNotes?: string;
  discordContent?: string;
  clanMailContent?: string;
  clanChatContent?: string;
  publishedAt?: string | Date;
  creationTime?: string | Date;
}

interface AnnouncementEditorProps {
  data: AnnouncementEditorData;
}

export function AnnouncementEditor({ data }: AnnouncementEditorProps) {
  const [title, setTitle] = useState(data.title || "");
  const [eventType, setEventType] = useState(data.eventType ?? 1);
  const [eventDate, setEventDate] = useState(() => {
    if (!data.eventDate) return "";
    const d = new Date(data.eventDate);
    return d.toISOString().split("T")[0];
  });
  const [tone, setTone] = useState(data.tone ?? 1);
  const [roughNotes, setRoughNotes] = useState(data.roughNotes || "");
  const [discordContent, setDiscordContent] = useState(
    data.discordContent || ""
  );
  const [clanMailContent, setClanMailContent] = useState(
    data.clanMailContent || ""
  );
  const [clanChatContent, setClanChatContent] = useState(
    data.clanChatContent || ""
  );

  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isOverClanMailLimit =
    clanMailContent.length > CHAR_LIMITS.clanMailContent;
  const isOverClanChatLimit =
    clanChatContent.length > CHAR_LIMITS.clanChatContent;
  const isSaveDisabled = saving || isOverClanMailLimit || isOverClanChatLimit;

  const formatDate = useCallback((dateValue?: string | Date) => {
    if (!dateValue) return "—";
    const d = new Date(dateValue);
    return d.toLocaleDateString();
  }, []);

  async function handleSave() {
    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const result = await updateAnnouncementAction(data.id!, {
        title,
        eventType,
        tone,
        eventDate: new Date(eventDate),
        roughNotes,
        discordContent,
        clanMailContent,
        clanChatContent,
      });

      if (result.success) {
        setSuccessMessage("Announcement saved successfully.");
        setTimeout(() => {
          setSuccessMessage(null);
        }, 3000);
      } else {
        setErrorMessage(result.message || "Save failed. Please try again.");
      }
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Success message */}
      {successMessage && (
        <div
          className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700"
          role="status"
        >
          {successMessage}
        </div>
      )}

      {/* Error message */}
      {errorMessage && (
        <div
          className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          role="alert"
        >
          {errorMessage}
        </div>
      )}

      {/* Read-only fields */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <span className="block text-sm font-medium text-gray-700">
            Status
          </span>
          <span className="mt-1 inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700">
            {STATUS_LABELS[data.status ?? 1] ?? "Unknown"}
          </span>
        </div>
        <div>
          <span className="block text-sm font-medium text-gray-700">
            Created
          </span>
          <span className="mt-1 block text-sm text-gray-600">
            {formatDate(data.creationTime)}
          </span>
        </div>
        <div>
          <span className="block text-sm font-medium text-gray-700">
            Published At
          </span>
          <span className="mt-1 block text-sm text-gray-600">
            {formatDate(data.publishedAt)}
          </span>
        </div>
      </div>

      {/* Editable fields */}
      <div className="space-y-5">
        {/* Title */}
        <div>
          <label
            htmlFor="editor-title"
            className="block text-sm font-medium text-gray-700"
          >
            Title
          </label>
          <input
            id="editor-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {/* Event Type */}
        <div>
          <label
            htmlFor="editor-eventType"
            className="block text-sm font-medium text-gray-700"
          >
            Event Type
          </label>
          <select
            id="editor-eventType"
            value={eventType}
            onChange={(e) => setEventType(Number(e.target.value))}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {/* Event Date */}
        <div>
          <label
            htmlFor="editor-eventDate"
            className="block text-sm font-medium text-gray-700"
          >
            Event Date
          </label>
          <input
            id="editor-eventDate"
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {/* Tone */}
        <div>
          <label
            htmlFor="editor-tone"
            className="block text-sm font-medium text-gray-700"
          >
            Tone
          </label>
          <select
            id="editor-tone"
            value={tone}
            onChange={(e) => setTone(Number(e.target.value))}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {Object.entries(TONE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {/* Rough Notes */}
        <div>
          <label
            htmlFor="editor-roughNotes"
            className="block text-sm font-medium text-gray-700"
          >
            Rough Notes
          </label>
          <textarea
            id="editor-roughNotes"
            value={roughNotes}
            onChange={(e) => setRoughNotes(e.target.value)}
            rows={3}
            maxLength={2000}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {/* Discord Content */}
        <div>
          <label
            htmlFor="editor-discordContent"
            className="block text-sm font-medium text-gray-700"
          >
            Discord Content
          </label>
          <textarea
            id="editor-discordContent"
            value={discordContent}
            onChange={(e) => setDiscordContent(e.target.value)}
            rows={5}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {/* Clan Mail Content */}
        <div>
          <label
            htmlFor="editor-clanMailContent"
            className="block text-sm font-medium text-gray-700"
          >
            Clan Mail Content
          </label>
          <textarea
            id="editor-clanMailContent"
            value={clanMailContent}
            onChange={(e) => setClanMailContent(e.target.value)}
            rows={4}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <div className="mt-1 flex justify-end">
            <CharacterCounter
              count={clanMailContent.length}
              max={CHAR_LIMITS.clanMailContent}
            />
          </div>
        </div>

        {/* Clan Chat Content */}
        <div>
          <label
            htmlFor="editor-clanChatContent"
            className="block text-sm font-medium text-gray-700"
          >
            Clan Chat Content
          </label>
          <textarea
            id="editor-clanChatContent"
            value={clanChatContent}
            onChange={(e) => setClanChatContent(e.target.value)}
            rows={3}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <div className="mt-1 flex justify-end">
            <CharacterCounter
              count={clanChatContent.length}
              max={CHAR_LIMITS.clanChatContent}
            />
          </div>
        </div>
      </div>

      {/* Save button */}
      <div className="pt-4">
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaveDisabled}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving && (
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
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  );
}
