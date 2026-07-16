"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { fetchAnnouncementsAction } from "@/lib/actions/announcements";
import {
  EVENT_TYPE_LABELS,
  STATUS_LABELS,
} from "@/lib/types/announcement";
import type { AnnouncementDto } from "@/services/generated/AnnouncementsAPI";
import { AnnouncementStatus } from "@/services/generated/AnnouncementsAPI";

export function DashboardContent() {
  const [announcements, setAnnouncements] = useState<AnnouncementDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAnnouncementsAction();
      setAnnouncements(result.data);
      if (result.error) {
        setError(result.error);
      }
    } catch {
      setError("Could not load announcements. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <svg
          className="h-8 w-8 animate-spin text-blue-600"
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
        <span className="ml-3 text-sm text-gray-600">
          Loading announcements...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-sm text-red-700">{error}</p>
        <button
          onClick={fetchData}
          className="mt-3 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
        >
          Retry
        </button>
      </div>
    );
  }

  if (announcements.length === 0) {
    return (
      <div className="rounded-md border border-gray-200 bg-white p-8 text-center">
        <p className="text-gray-600">No announcements yet.</p>
        <Link
          href="/announcements/new"
          className="mt-4 inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Create your first announcement
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {announcements.map((announcement) => (
        <Link
          key={announcement.id}
          href={`/announcements/${announcement.id}`}
          className="block rounded-md border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md"
        >
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-base font-medium text-gray-900">
                {announcement.title}
              </h3>
              <div className="mt-1 flex items-center gap-3 text-sm text-gray-500">
                <span>
                  {EVENT_TYPE_LABELS[announcement.eventType ?? 0] ?? "Unknown"}
                </span>
                <span>·</span>
                <span>
                  {announcement.eventDate
                    ? new Date(announcement.eventDate).toLocaleDateString()
                    : "No date"}
                </span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span
                className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                  announcement.status === AnnouncementStatus._3
                    ? "bg-green-100 text-green-700"
                    : announcement.status === AnnouncementStatus._2
                      ? "bg-blue-100 text-blue-700"
                      : "bg-gray-100 text-gray-700"
                }`}
              >
                {STATUS_LABELS[announcement.status ?? 1] ?? "Draft"}
              </span>
              {announcement.status === AnnouncementStatus._3 && announcement.publishedAt && (
                <span className="text-xs text-gray-400">
                  Published{" "}
                  {new Date(announcement.publishedAt).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
