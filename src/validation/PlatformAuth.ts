import { z } from "zod";

export const platformLoginSchema = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(1).refine(
    (password) => Array.from(password).length <= 128,
    { message: "Password must contain at most 128 characters" },
  ),
});

export type PlatformLoginRequest = z.infer<typeof platformLoginSchema>;
