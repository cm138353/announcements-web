import Link from "next/link";

interface RegenerateLinkProps {
  title: string;
  eventType: number;
  tone: number;
  eventDate: string | Date;
  roughNotes?: string;
}

function formatDateToYYYYMMDD(date: string | Date): string {
  if (date instanceof Date) {
    return date.toISOString().split("T")[0];
  }
  // If it's already a string, try to parse and format it
  const parsed = new Date(date);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split("T")[0];
  }
  // Fallback: return as-is if it's already YYYY-MM-DD or unparseable
  return date;
}

export function RegenerateLink({
  title,
  eventType,
  tone,
  eventDate,
  roughNotes,
}: RegenerateLinkProps) {
  const query: Record<string, string> = {
    title,
    eventType: String(eventType),
    tone: String(tone),
    eventDate: formatDateToYYYYMMDD(eventDate),
  };

  if (roughNotes) {
    query.roughNotes = roughNotes;
  }

  return (
    <Link
      href={{
        pathname: "/announcements/new",
        query,
      }}
      className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
    >
      Regenerate
    </Link>
  );
}
