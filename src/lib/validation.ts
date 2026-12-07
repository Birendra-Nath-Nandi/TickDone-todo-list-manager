import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address.")
  .max(254, "That email is too long.")
  .email("Enter a valid email address.");

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(200, "That password is too long.");

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Tell us your name.")
    .max(60, "Keep your name under 60 characters."),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(200),
});

export const forgotSchema = z.object({ email: emailSchema });

export const resetSchema = z.object({
  token: z.string().min(20, "This reset link is incomplete."),
  password: passwordSchema,
});

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Tell us your name.")
    .max(60, "Keep your name under 60 characters."),
  avatarColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Pick a valid color."),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: passwordSchema,
});

const dueAtSchema = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Enter a valid date.")
  .nullable();

const subTaskSchema = z.object({
  id: z.string().optional(),
  title: z
    .string()
    .trim()
    .min(1, "Give the step a name.")
    .max(200, "Keep steps under 200 characters."),
  completed: z.boolean().optional(),
});

export const taskCreateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give your task a name.")
    .max(200, "Keep task names under 200 characters."),
  notes: z.string().max(5000, "Notes are limited to 5,000 characters.").optional(),
  priority: z.number().int().min(0).max(4).optional(),
  dueAt: dueAtSchema.optional(),
  dueHasTime: z.boolean().optional(),
  projectId: z.string().nullable().optional(),
  labelIds: z.array(z.string()).max(12).optional(),
  subTasks: z.array(subTaskSchema).max(50).optional(),
});

export const taskUpdateSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Give your task a name.")
      .max(200, "Keep task names under 200 characters.")
      .optional(),
    notes: z
      .string()
      .max(5000, "Notes are limited to 5,000 characters.")
      .optional(),
    priority: z.number().int().min(0).max(4).optional(),
    dueAt: dueAtSchema.optional(),
    dueHasTime: z.boolean().optional(),
    projectId: z.string().nullable().optional(),
    labelIds: z.array(z.string()).max(12).optional(),
    subTasks: z.array(subTaskSchema).max(50).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Nothing to update.",
  });

export const orderSchema = z.object({
  ids: z.array(z.string()).min(1).max(500),
});

export const projectCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name your project.")
    .max(40, "Keep project names under 40 characters."),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Pick a valid color.")
    .optional(),
  emoji: z.string().trim().max(8).nullable().optional(),
});

export const projectUpdateSchema = projectCreateSchema.partial();

export const labelCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name your label.")
    .max(24, "Keep labels under 24 characters."),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Pick a valid color.")
    .optional(),
});
