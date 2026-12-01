import { z } from 'zod';

const text = z.string().refine((value) => value.trim().length > 0, 'Teks wajib diisi.');
export const optionLetters = ['A', 'B', 'C', 'D', 'E'] as const;
export const defaultCta =
  'Mau latihan? Coba seratus sepuluh soal Tryout Gratis Bedah SKD: TWK, TIU, TKP dalam seratus menit. Dapatkan peta kelemahanmu. Link di bio, gratis!';

export const ReelConfigSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    no_soal: z.number().int().positive(),
    subtes: z.enum(['TIU', 'TWK', 'TKP']),
    topik: text,
    label: text,
    soal: text,
    opsi: z.tuple([text, text, text, text, text]),
    kunci: z.enum(optionLetters),
    kunci_teks: text,
    pembahasan: text,
    narasi: z.tuple([text, text, text, text, text, z.literal(defaultCta)]),
    tampilan: z
      .object({
        judulHook: z.tuple([text, text]).optional(),
        catatanJawaban: text.optional(),
        caption: z.tuple([text, text, text, text, text, text]).optional(),
      })
      .optional(),
    kampanye: z
      .string()
      .regex(/^[0-9]+$/)
      .optional(),
  })
  .strict()
  .superRefine((config, context) => {
    if (config.kunci_teks !== config.opsi[optionLetters.indexOf(config.kunci)]) {
      context.addIssue({
        code: 'custom',
        path: ['kunci_teks'],
        message: 'Teks kunci harus sama persis dengan opsi yang dipilih.',
      });
    }
  });

export type ReelConfig = z.infer<typeof ReelConfigSchema>;
