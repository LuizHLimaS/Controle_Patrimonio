
import { z } from "zod";

const userRoleSchema = z.enum(["ADMIN", "SUPER_ADMIN"]);

export const createUserSchema = z.object({
  username: z.string().trim().min(2).max(100),

  email: z.string().trim().email().max(255).transform(
    (value) => value.toLowerCase()
  ),

  password: z.string().min(12).max(128),

  role: userRoleSchema,
});

export const updateUserSchema = z.object({
  username: z.string().trim().min(2).max(100).optional(),

  email: z.string().trim().email().max(255).transform(
    (value) => value.toLowerCase()
  ).optional(),

  role: userRoleSchema.optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "Informe pelo menos um campo para atualização.",
  }
);

export const updateUserStatusSchema = z.object({
  active: z.boolean(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UpdateUserStatusInput = z.infer<
  typeof updateUserStatusSchema
>;
