"use client";

import Link from "next/link";
import { AnnouncementDto, AnnouncementStatus } from "@/services/generated/AnnouncementsAPI";
import { EVENT_TYPE_LABELS, STATUS_LABELS } from "@/lib/types/announcement";

interface AnnouncementListProps {
  announcements: AnnouncementDto[];
}

interface AnnouncementCardProps {
  announcement: AnnouncementDto;
}

function formatDate(date: Date | undefined): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function AnnouncementList({ announcements }: AnnouncementListProps) {
  if (announcements.length === 0) {
    return (
      <div className="py-12 text-center text-gray-500">
        <p>No announcements yet. Create your first one!</p>
      </div>
    );
  }

  const sorted = [...announcements].sort((a, b) => {
    const dateA = a.eventDate ? new Date(a.eventDate).getTime() : 0;
    const dateB = b.eventDate ? new Date(b.eventDate).getTime() : 0;
    return dateB - dateA;
  });

  return (
    <div className="flex flex-col gap-4">
      {sorted.map((announcement) => (
        <AnnouncementCard key={announcement.id} announcement={announcement} />
      ))}
    </div>
  );
}

export function AnnouncementCard({ announcement }: AnnouncementCardProps) {
  const statusValue = announcement.status as number | undefined;
  const eventTypeValue = announcement.eventType as number | undefined;

  return (
    <Link
      href={`/announcements/${announcement.id}`}
      className="block rounded-lg border border-gray-200 p-4 shadow-sm transition-shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-lg font-medium text-gray-900">
            {announcement.title || "Untitled"}
          </h3>
          {statusValue !== undefined && STATUS_LABELS[statusValue] && (
            <span
              className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                statusValue === AnnouncementStatus._3
                  ? "bg-green-100 text-green-800"
                  : statusValue === AnnouncementStatus._2
                    ? "bg-blue-100 text-blue-800"
                    : "bg-gray-100 text-gray-800"
              }`}
            >
              {STATUS_LABELS[statusValue]}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
          {eventTypeValue !== undefined && EVENT_TYPE_LABELS[eventTypeValue] && (
            <span>{EVENT_TYPE_LABELS[eventTypeValue]}</span>
          )}
          <span>Event: {formatDate(announcement.eventDate)}</span>
          {announcement.status === AnnouncementStatus._3 && announcement.publishedAt && (
            <span>Published: {formatDate(announcement.publishedAt)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
