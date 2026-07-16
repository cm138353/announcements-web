"use client";

import { Suspense, useActionState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { generateAction } from "@/lib/actions/announcements";
import { EVENT_TYPE_LABELS, TONE_LABELS } from "@/lib/types/announcement";
import type { AnnouncementFormState } from "@/lib/types/announcement";

const initialState: AnnouncementFormState = {};

function NewAnnouncementForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [state, formAction, pending] = useActionState(
    generateAction,
    initialState
  );

  useEffect(() => {
    if (state.data?.id) {
      router.push(`/announcements/${state.data.id}`);
    }
  }, [state.data, router]);

  const today = new Date().toISOString().split("T")[0];

  // Read query parameters for pre-filling, with form data taking priority (preserves values on error)
  const prefillTitle = state._formData?.title || searchParams.get("title") || "";
  const prefillEventType = state._formData?.eventType || searchParams.get("eventType") || "";
  const prefillTone = state._formData?.tone || searchParams.get("tone") || "";
  const prefillEventDate = state._formData?.eventDate || searchParams.get("eventDate") || "";
  const prefillRoughNotes = state._formData?.roughNotes || searchParams.get("roughNotes") || "";

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">
        Create Announcement
      </h1>

      {state.message && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {state.message}
        </div>
      )}

      <form action={formAction} key={JSON.stringify(state._formData || {})} className="space-y-5">
        <div>
          <label
            htmlFor="title"
            className="block text-sm font-medium text-gray-700"
          >
            Title <span className="text-red-500">*</span>
          </label>
          <input
            id="title"
            name="title"
            type="text"
            maxLength={100}
            defaultValue={prefillTitle}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {state.errors?.title && (
            <p className="mt-1 text-sm text-red-600">
              {state.errors.title[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="eventType"
            className="block text-sm font-medium text-gray-700"
          >
            Event Type <span className="text-red-500">*</span>
          </label>
          <select
            id="eventType"
            name="eventType"
            defaultValue={prefillEventType}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">Select an event type</option>
            {Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {state.errors?.eventType && (
            <p className="mt-1 text-sm text-red-600">
              {state.errors.eventType[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="tone"
            className="block text-sm font-medium text-gray-700"
          >
            Tone <span className="text-red-500">*</span>
          </label>
          <select
            id="tone"
            name="tone"
            defaultValue={prefillTone}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">Select a tone</option>
            {Object.entries(TONE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {state.errors?.tone && (
            <p className="mt-1 text-sm text-red-600">
              {state.errors.tone[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="eventDate"
            className="block text-sm font-medium text-gray-700"
          >
            Event Date <span className="text-red-500">*</span>
          </label>
          <input
            id="eventDate"
            name="eventDate"
            type="date"
            required
            min={today}
            defaultValue={prefillEventDate}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {state.errors?.eventDate && (
            <p className="mt-1 text-sm text-red-600">
              {state.errors.eventDate[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="roughNotes"
            className="block text-sm font-medium text-gray-700"
          >
            Rough Notes
          </label>
          <textarea
            id="roughNotes"
            name="roughNotes"
            rows={4}
            maxLength={2000}
            defaultValue={prefillRoughNotes}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {state.errors?.roughNotes && (
            <p className="mt-1 text-sm text-red-600">
              {state.errors.roughNotes[0]}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? (
            <span className="inline-flex items-center gap-2">
              <svg
                className="h-4 w-4 animate-spin"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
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
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Generating...
            </span>
          ) : (
            "Generate Announcement"
          )}
        </button>
      </form>
    </div>
  );
}

export default function NewAnnouncementPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl">
          <h1 className="mb-6 text-2xl font-bold text-gray-900">
            Create Announcement
          </h1>
          <div className="animate-pulse space-y-5">
            <div className="h-10 rounded-md bg-gray-200" />
            <div className="h-10 rounded-md bg-gray-200" />
            <div className="h-10 rounded-md bg-gray-200" />
            <div className="h-10 rounded-md bg-gray-200" />
            <div className="h-24 rounded-md bg-gray-200" />
            <div className="h-10 rounded-md bg-gray-200" />
          </div>
        </div>
      }
    >
      <NewAnnouncementForm />
    </Suspense>
  );
}
