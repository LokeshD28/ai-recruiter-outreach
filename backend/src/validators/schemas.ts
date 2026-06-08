import { z } from "zod";
import { EMAIL_TONES } from "shared";

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().toLowerCase().email("A valid email is required"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("A valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export const generateEmailSchema = z.object({
  resumeId: z.string().min(1, "resumeId is required"),
  companyName: z.string().trim().min(1, "Company name is required").max(200),
  recruiterEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email("A valid recruiter email is required"),
  jobDescription: z
    .string()
    .trim()
    .min(20, "Please paste a fuller job description (min 20 chars)")
    .max(20000),
  tone: z.enum(EMAIL_TONES).optional(),
  additionalNotes: z.string().trim().max(2000).optional(),
});

export const regenerateEmailSchema = z.object({
  tone: z.enum(EMAIL_TONES).optional(),
  additionalNotes: z.string().trim().max(2000).optional(),
});

export const updateEmailSchema = z.object({
  subject: z.string().trim().min(1, "Subject is required").max(300),
  body: z.string().trim().min(1, "Body is required").max(20000),
});

export const sendEmailSchema = z.object({
  subject: z.string().trim().min(1).max(300).optional(),
  body: z.string().trim().min(1).max(20000).optional(),
});

export const idParamSchema = z.object({
  id: z.string().min(1),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
