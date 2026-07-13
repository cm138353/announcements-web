import { AnnouncementDto } from "@/services/generated/AnnouncementsAPI";

export const EVENT_TYPE_LABELS: Record<number, string> = {
  0: "Clan War",
  1: "CWL",
  2: "Raid Weekend",
  3: "Clan Games",
  4: "League Promotion",
  5: "Trophy Push",
  6: "Friendly War",
  7: "Donation Event",
  8: "Base Review",
  9: "Other",
};

export const TONE_LABELS: Record<number, string> = {
  0: "Professional",
  1: "Casual",
  2: "Hype",
  3: "Urgent",
};

export const STATUS_LABELS: Record<number, string> = {
  1: "Draft",
  2: "Generated",
  3: "Published",
};

export type AuthFormState = {
  errors?: Record<string, string[]>;
  message?: string;
  success?: boolean;
  _formData?: Record<string, string>;
};

export type AnnouncementFormState = {
  errors?: Record<string, string[]>;
  message?: string;
  data?: AnnouncementDto;
};
