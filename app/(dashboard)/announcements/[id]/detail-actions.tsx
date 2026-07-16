"use client";

import { useRouter } from "next/navigation";
import { DeleteButton } from "@/components/delete-button";
import { PublishButton } from "@/components/publish-button";
import { RegenerateLink } from "@/components/regenerate-link";

interface DetailActionsProps {
  announcementId: string;
  showPublish: boolean;
  showDelete: boolean;
  showRegenerate: boolean;
  title: string;
  eventType: number;
  tone: number;
  eventDate: string | Date;
  roughNotes?: string;
}

export function DetailActions({
  announcementId,
  showPublish,
  showDelete,
  showRegenerate,
  title,
  eventType,
  tone,
  eventDate,
  roughNotes,
}: DetailActionsProps) {
  const router = useRouter();

  function handleStatusChange() {
    router.refresh();
  }

  return (
    <div className="mt-8 border-t border-gray-200 pt-6">
      <h2 className="mb-4 text-sm font-medium text-gray-700">Actions</h2>
      <div className="flex flex-wrap items-center gap-3">
        {showRegenerate && (
          <RegenerateLink
            title={title}
            eventType={eventType}
            tone={tone}
            eventDate={eventDate}
            roughNotes={roughNotes}
          />
        )}
        {showPublish && (
          <PublishButton
            announcementId={announcementId}
            onStatusChange={handleStatusChange}
          />
        )}
        {showDelete && <DeleteButton announcementId={announcementId} />}
      </div>
    </div>
  );
}
