import { z } from "zod";

export const loginSchema = z.object({
  userNameOrEmailAddress: z.string().min(1, "Username or email is required"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional(),
});

export const registerSchema = z.object({
  userName: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(128, "Username cannot exceed 128 characters"),
  emailAddress: z
    .string()
    .email("Invalid email address")
    .max(256, "Email cannot exceed 256 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  appName: z.string().min(1, "App name is required"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
