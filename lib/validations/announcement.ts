import { z } from "zod";

export const announcementSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(100, "Title cannot exceed 100 characters"),
  eventType: z.coerce.number().int().min(0).max(9),
  tone: z.coerce.number().int().min(0).max(3),
  eventDate: z.coerce.date().refine(
    (d) => d >= new Date(new Date().toDateString()),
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
