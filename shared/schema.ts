import { z } from "zod";

export const dialectTypes = ["auto", "quran", "msa", "egyptian", "levantine"] as const;
export type DialectType = (typeof dialectTypes)[number];

export const dialectLabels: Record<DialectType, string> = {
  auto: "Auto",
  quran: "Quran",
  msa: "MSA",
  egyptian: "Egyptian",
  levantine: "Levantine",
};

export const quickAnalysisSchema = z.object({
  surfaceForm: z.string(),
  normalizedForm: z.string(),
  romanization: z.string(),
  primaryMeaning: z.string(),
  detectedDialects: z.array(z.enum(dialectTypes)),
  hasTashkeel: z.boolean(),
});

export type QuickAnalysis = z.infer<typeof quickAnalysisSchema>;

export const dialectComparisonSchema = z.object({
  dialect: z.enum(dialectTypes),
  spelling: z.string(),
  pronunciation: z.string(),
  meaning: z.string(),
  confidence: z.enum(["high", "medium", "low", "na"]),
});

export type DialectComparison = z.infer<typeof dialectComparisonSchema>;

export const deepAnalysisSchema = z.object({
  surfaceForm: z.string(),
  normalizedForm: z.string(),
  comparisons: z.array(dialectComparisonSchema),
  tashkeelAnalysis: z.object({
    present: z.boolean(),
    details: z.string().nullable(),
  }),
  usageNotes: z.string().nullable(),
});

export type DeepAnalysis = z.infer<typeof deepAnalysisSchema>;

export const savedWordSchema = z.object({
  id: z.string(),
  surfaceForm: z.string(),
  normalizedForm: z.string(),
  romanization: z.string(),
  primaryMeaning: z.string(),
  detectedDialects: z.array(z.enum(dialectTypes)),
  lookupCount: z.number(),
  savedAt: z.string(),
});

export type SavedWord = z.infer<typeof savedWordSchema>;

export const insertSavedWordSchema = savedWordSchema.omit({ id: true, savedAt: true, lookupCount: true });
export type InsertSavedWord = z.infer<typeof insertSavedWordSchema>;

export const analyzeRequestSchema = z.object({
  text: z.string().min(1),
  context: z.enum(dialectTypes).default("auto"),
});

export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;
