import Link from "next/link";
import { fetchAnnouncementAction } from "@/lib/actions/announcements";
import { AnnouncementStatus } from "@/services/generated/AnnouncementsAPI";
import { AnnouncementEditor } from "@/components/announcement-editor";
import { DetailActions } from "./detail-actions";

export default async function AnnouncementDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let announcement;
  let loadError: string | null = null;

  try {
    announcement = await fetchAnnouncementAction(id);
  } catch (error: unknown) {
    loadError =
      error instanceof Error
        ? error.message
        : "Failed to load announcement. Please try again.";
  }

  // Handle 404 — announcement not found
  if (!loadError && !announcement) {
    return (
      <div className="mx-auto max-w-3xl py-10 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Not Found</h1>
        <p className="mt-2 text-gray-600">
          The announcement you are looking for does not exist.
        </p>
        <Link
          href="/announcements"
          className="mt-4 inline-block text-sm font-medium text-blue-600 hover:text-blue-500"
        >
          &larr; Back to Announcements
        </Link>
      </div>
    );
  }

  // Handle other errors
  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <div
          className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          role="alert"
        >
          {loadError}
        </div>
        <Link
          href="/announcements"
          className="mt-4 inline-block text-sm font-medium text-blue-600 hover:text-blue-500"
        >
          &larr; Back to Announcements
        </Link>
      </div>
    );
  }

  // At this point, announcement is guaranteed to be non-null
  const data = announcement!;
  const isPublished = data.status === AnnouncementStatus._3;
  const hasDiscordContent =
    data.discordContent !== undefined &&
    data.discordContent !== null &&
    data.discordContent.trim() !== "";

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/announcements"
        className="mb-4 inline-block text-sm font-medium text-blue-600 hover:text-blue-500"
      >
        &larr; Back to Announcements
      </Link>

      {/* Editor handles all editable fields and save */}
      <AnnouncementEditor
        data={{
          id: data.id,
          title: data.title,
          eventType: data.eventType,
          eventDate: data.eventDate,
          tone: data.tone,
          status: data.status,
          roughNotes: data.roughNotes,
          discordContent: data.discordContent,
          clanMailContent: data.clanMailContent,
          clanChatContent: data.clanChatContent,
          publishedAt: data.publishedAt,
          creationTime: data.creationTime,
        }}
      />

      {/* Actions section below editor */}
      {!isPublished && (
        <DetailActions
          announcementId={data.id!}
          showPublish={hasDiscordContent}
          showDelete={true}
          showRegenerate={true}
          title={data.title || ""}
          eventType={data.eventType ?? 1}
          tone={data.tone ?? 1}
          eventDate={data.eventDate || new Date()}
          roughNotes={data.roughNotes}
        />
      )}
    </div>
  );
}
