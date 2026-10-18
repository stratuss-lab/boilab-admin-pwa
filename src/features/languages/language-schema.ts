import { z } from 'zod';

export const languageFormSchema = z.object({
  code: z
    .string()
    .regex(/^[A-Za-z0-9-]{2,16}$/, '2–16 letters, digits or hyphens'),
  name: z.string().min(1, 'Required').max(120),
  nativeName: z.string().max(120).optional(),
  displayOrder: z.number().int().min(0),
  isActive: z.boolean(),
});

export type LanguageFormValues = z.infer<typeof languageFormSchema>;
