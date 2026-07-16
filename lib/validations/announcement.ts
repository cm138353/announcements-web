import { z } from "zod";

export const announcementSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(100, "Title cannot exceed 100 characters"),
  eventType: z.coerce.number().int().min(1).max(10),
  tone: z.coerce.number().int().min(1).max(4),
  eventDate: z.coerce.date().refine(
    (d) => {
      // Compare date portions only (ignore timezone offsets)
      const input = d.toISOString().split("T")[0];
      const today = new Date().toISOString().split("T")[0];
      return input >= today;
    },
    {
      message: "Event date must be today or later",
    }
  ),
  roughNotes: z
    .string()
    .max(2000, "Notes cannot exceed 2000 characters")
    .optional()
    .or(z.literal("")),
});

export type AnnouncementFormValues = z.infer<typeof announcementSchema>;

export const updateAnnouncementSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(100, "Title cannot exceed 100 characters"),
  eventType: z.coerce.number().int().min(1).max(10),
  tone: z.coerce.number().int().min(1).max(4),
  eventDate: z.coerce.date(),
  roughNotes: z
    .string()
    .max(2000, "Notes cannot exceed 2000 characters")
    .optional()
    .or(z.literal("")),
  discordContent: z.string().optional().or(z.literal("")),
  clanMailContent: z
    .string()
    .max(256, "Clan mail cannot exceed 256 characters")
    .optional()
    .or(z.literal("")),
  clanChatContent: z
    .string()
    .max(128, "Clan chat cannot exceed 128 characters")
    .optional()
    .or(z.literal("")),
});

export type UpdateAnnouncementFormValues = z.infer<typeof updateAnnouncementSchema>;
