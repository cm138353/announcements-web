import Link from "next/link";
import { fetchAnnouncementAction } from "@/lib/actions/announcements";
import {
  EVENT_TYPE_LABELS,
  TONE_LABELS,
  STATUS_LABELS,
} from "@/lib/types/announcement";
import { AnnouncementStatus } from "@/services/generated/AnnouncementsAPI";
import { PublishButton } from "@/components/publish-button";

export default async function AnnouncementDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const announcement = await fetchAnnouncementAction(id);

  if (!announcement) {
    return (
      <div className="mx-auto max-w-3xl py-10 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Not Found</h1>
        <p className="mt-2 text-gray-600">
          The announcement you are looking for does not exist.
        </p>
        <Link
          href="/dashboard"
          className="mt-4 inline-block text-sm font-medium text-blue-600 hover:text-blue-500"
        >
          &larr; Back to Dashboard
        </Link>
      </div>
    );
  }

  const isPublished = announcement.status === AnnouncementStatus._3;
  const hasDiscordContent =
    announcement.discordContent !== undefined &&
    announcement.discordContent !== null &&
    announcement.discordContent.trim() !== "";

  const eventDateDisplay = announcement.eventDate
    ? new Date(announcement.eventDate).toLocaleDateString()
    : "—";

  const publishedAtDisplay = announcement.publishedAt
    ? new Date(announcement.publishedAt).toLocaleDateString()
    : null;

  // Build regenerate URL with query params to pre-fill the form
  const regenerateParams = new URLSearchParams();
  if (announcement.title) regenerateParams.set("title", announcement.title);
  if (announcement.eventType !== undefined)
    regenerateParams.set("eventType", String(announcement.eventType));
  if (announcement.tone !== undefined)
    regenerateParams.set("tone", String(announcement.tone));
  if (announcement.eventDate)
    regenerateParams.set(
      "eventDate",
      new Date(announcement.eventDate).toISOString().split("T")[0]
    );
  if (announcement.roughNotes)
    regenerateParams.set("roughNotes", announcement.roughNotes);
  const regenerateHref = `/announcements/new?${regenerateParams.toString()}`;

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/dashboard"
        className="mb-4 inline-block text-sm font-medium text-blue-600 hover:text-blue-500"
      >
        &larr; Back to Dashboard
      </Link>

      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {announcement.title || "Untitled Announcement"}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-gray-500">
            <span>{eventDateDisplay}</span>
            <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
              {EVENT_TYPE_LABELS[announcement.eventType ?? 0] ?? "Unknown"}
            </span>
            <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
              {TONE_LABELS[announcement.tone ?? 0] ?? "Unknown"}
            </span>
            <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700">
              {STATUS_LABELS[announcement.status ?? 1] ?? "Unknown"}
            </span>
          </div>
        </div>
      </div>

      {/* Published info */}
      {isPublished && publishedAtDisplay && (
        <div className="mb-6 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          Published on {publishedAtDisplay}
        </div>
      )}

      {/* No content warning */}
      {!hasDiscordContent && (
        <div className="mb-6 rounded-md border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-700">
          Content generation produced no result. Please try regenerating.
        </div>
      )}

      {/* Content sections */}
      {hasDiscordContent && (
        <div className="space-y-6">
          <ContentSection
            title="Discord Content"
            content={announcement.discordContent!}
          />
          {announcement.clanMailContent && (
            <ContentSection
              title="Clan Mail Content"
              content={announcement.clanMailContent}
            />
          )}
          {announcement.clanChatContent && (
            <ContentSection
              title="Clan Chat Content"
              content={announcement.clanChatContent}
            />
          )}
        </div>
      )}

      {/* Rough Notes */}
      {announcement.roughNotes && (
        <div className="mt-6">
          <h2 className="mb-2 text-sm font-medium text-gray-700">
            Rough Notes
          </h2>
          <div className="rounded-md border border-gray-200 bg-gray-50 p-3 text-sm text-gray-600 whitespace-pre-wrap">
            {announcement.roughNotes}
          </div>
        </div>
      )}

      {/* Actions — show Regenerate and Publish when not published */}
      {!isPublished && (
        <div className="mt-8 flex items-center gap-3">
          <Link
            href={regenerateHref}
            className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Regenerate
          </Link>
          {hasDiscordContent && (
            <PublishButton announcementId={announcement.id!} />
          )}
        </div>
      )}
    </div>
  );
}

function ContentSection({
  title,
  content,
}: {
  title: string;
  content: string;
}) {
  return (
    <div>
      <h2 className="mb-2 text-sm font-medium text-gray-700">{title}</h2>
      <div className="rounded-md border border-gray-200 bg-white p-4 text-sm text-gray-800 whitespace-pre-wrap">
        {content}
      </div>
    </div>
  );
}
