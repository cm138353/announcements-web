import { AnnouncementDto } from "@/services/generated/AnnouncementsAPI";

export const EVENT_TYPE_LABELS: Record<number, string> = {
  1: "CWL",
  2: "Clan Games",
  3: "Raid Weekend",
  4: "Regular War",
  5: "Giveaway",
  6: "Recruitment",
  7: "Update",
  8: "Summer Jam",
  9: "Hammer Jam",
  10: "Other",
};

export const TONE_LABELS: Record<number, string> = {
  1: "Professional",
  2: "Friendly",
  3: "Competitive",
  4: "Funny",
};

export const STATUS_LABELS: Record<number, string> = {
  1: "Draft",
  2: "Generated",
  3: "Published",
};

export const CHAR_LIMITS = {
  clanMailContent: 256,
  clanChatContent: 128,
} as const;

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
  _formData?: Record<string, string>;
};
