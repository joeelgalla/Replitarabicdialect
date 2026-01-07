import { randomUUID } from "crypto";
import type { SavedWord, InsertSavedWord, QuickAnalysis, DeepAnalysis, DialectType } from "@shared/schema";

export interface IStorage {
  getSavedWords(): Promise<SavedWord[]>;
  getSavedWord(id: string): Promise<SavedWord | undefined>;
  getSavedWordByNormalizedForm(normalizedForm: string): Promise<SavedWord | undefined>;
  createSavedWord(word: InsertSavedWord): Promise<SavedWord>;
  deleteSavedWord(id: string): Promise<boolean>;
  incrementLookupCount(id: string): Promise<void>;
  getCachedQuickAnalysis(normalizedForm: string): Promise<QuickAnalysis | undefined>;
  cacheQuickAnalysis(analysis: QuickAnalysis): Promise<void>;
  getCachedDeepAnalysis(normalizedForm: string): Promise<DeepAnalysis | undefined>;
  cacheDeepAnalysis(analysis: DeepAnalysis): Promise<void>;
}

function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .trim();
}

function hasTashkeel(text: string): boolean {
  return /[\u064B-\u065F\u0670]/.test(text);
}

function romanizeArabic(text: string): string {
  const romanization: Record<string, string> = {
    "ا": "a", "أ": "'a", "إ": "'i", "آ": "aa", "ب": "b", "ت": "t", "ث": "th",
    "ج": "j", "ح": "H", "خ": "kh", "د": "d", "ذ": "dh", "ر": "r", "ز": "z",
    "س": "s", "ش": "sh", "ص": "S", "ض": "D", "ط": "T", "ظ": "DH",
    "ع": "'", "غ": "gh", "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m",
    "ن": "n", "ه": "h", "ة": "a", "و": "w", "ي": "y", "ى": "a",
    "ء": "'", "ئ": "'", "ؤ": "'",
  };
  
  let result = "";
  for (const char of text) {
    if (romanization[char]) {
      result += romanization[char];
    } else if (/[\u064B-\u065F\u0670]/.test(char)) {
      continue;
    } else if (char === " ") {
      result += " ";
    }
  }
  return result;
}

function detectDialects(text: string, context: DialectType): DialectType[] {
  const normalized = normalizeArabic(text);
  const dialects: DialectType[] = [];
  
  const egyptianMarkers = ["عايز", "فين", "ازيك", "كده", "ده", "دي", "ايه", "ليه", "مش", "بتاع"];
  const levantineMarkers = ["شو", "كيفك", "هيك", "هلق", "منيح", "وين", "كتير", "هاي"];
  const quranicMarkers = ["الذين", "إن", "الله", "رب", "قل", "يوم"];
  
  if (context !== "auto") {
    dialects.push(context);
  }
  
  if (egyptianMarkers.some(m => normalized.includes(m))) {
    if (!dialects.includes("egyptian")) dialects.push("egyptian");
  }
  if (levantineMarkers.some(m => normalized.includes(m))) {
    if (!dialects.includes("levantine")) dialects.push("levantine");
  }
  if (quranicMarkers.some(m => normalized.includes(m))) {
    if (!dialects.includes("quran")) dialects.push("quran");
  }
  
  if (dialects.length === 0) {
    dialects.push("msa");
  }
  
  return dialects;
}

const wordMeanings: Record<string, { meaning: string; dialects: DialectType[] }> = {
  "كتاب": { meaning: "book", dialects: ["msa", "quran"] },
  "بيت": { meaning: "house, home", dialects: ["msa", "egyptian", "levantine"] },
  "ماء": { meaning: "water", dialects: ["msa", "quran"] },
  "مويه": { meaning: "water (colloquial)", dialects: ["egyptian"] },
  "ميه": { meaning: "water (Egyptian)", dialects: ["egyptian"] },
  "شمس": { meaning: "sun", dialects: ["msa", "quran"] },
  "قمر": { meaning: "moon", dialects: ["msa", "quran"] },
  "كبير": { meaning: "big, large", dialects: ["msa", "egyptian", "levantine"] },
  "صغير": { meaning: "small, little", dialects: ["msa", "egyptian", "levantine"] },
  "جميل": { meaning: "beautiful", dialects: ["msa"] },
  "حلو": { meaning: "sweet, nice, beautiful", dialects: ["egyptian", "levantine"] },
  "كويس": { meaning: "good, fine", dialects: ["egyptian"] },
  "منيح": { meaning: "good (Levantine)", dialects: ["levantine"] },
  "عايز": { meaning: "want (Egyptian)", dialects: ["egyptian"] },
  "بدي": { meaning: "want (Levantine)", dialects: ["levantine"] },
  "فين": { meaning: "where (Egyptian)", dialects: ["egyptian"] },
  "وين": { meaning: "where (Levantine)", dialects: ["levantine"] },
  "ايه": { meaning: "what (Egyptian)", dialects: ["egyptian"] },
  "شو": { meaning: "what (Levantine)", dialects: ["levantine"] },
  "الله": { meaning: "God, Allah", dialects: ["msa", "quran", "egyptian", "levantine"] },
  "السلام": { meaning: "peace", dialects: ["msa", "quran"] },
  "مرحبا": { meaning: "hello", dialects: ["msa", "levantine"] },
  "اهلا": { meaning: "hello, welcome", dialects: ["msa", "egyptian", "levantine"] },
  "شكرا": { meaning: "thank you", dialects: ["msa", "egyptian", "levantine"] },
  "يوم": { meaning: "day", dialects: ["msa", "quran"] },
  "ليل": { meaning: "night", dialects: ["msa", "quran"] },
  "صباح": { meaning: "morning", dialects: ["msa", "egyptian", "levantine"] },
  "مساء": { meaning: "evening", dialects: ["msa"] },
};

function getMeaning(text: string): string {
  const normalized = normalizeArabic(text);
  for (const [word, data] of Object.entries(wordMeanings)) {
    if (normalizeArabic(word) === normalized) {
      return data.meaning;
    }
  }
  return "meaning not in dictionary";
}

function getDialectComparisons(text: string): DeepAnalysis["comparisons"] {
  const normalized = normalizeArabic(text);
  const romanized = romanizeArabic(text);
  
  const dialectData: Record<DialectType, { spelling: string; pronunciation: string; meaning: string }> = {
    quran: { spelling: text, pronunciation: romanized, meaning: getMeaning(text) },
    msa: { spelling: text, pronunciation: romanized, meaning: getMeaning(text) },
    egyptian: { spelling: text, pronunciation: romanized, meaning: getMeaning(text) },
    levantine: { spelling: text, pronunciation: romanized, meaning: getMeaning(text) },
    auto: { spelling: "", pronunciation: "", meaning: "" },
  };
  
  if (normalized === normalizeArabic("ماء")) {
    dialectData.egyptian = { spelling: "ميه", pronunciation: "mayya", meaning: "water" };
    dialectData.levantine = { spelling: "موي", pronunciation: "moyy", meaning: "water" };
  }
  if (normalized === normalizeArabic("جميل")) {
    dialectData.egyptian = { spelling: "حلو", pronunciation: "Helw", meaning: "beautiful, nice" };
    dialectData.levantine = { spelling: "حلو", pronunciation: "Helu", meaning: "beautiful, nice" };
  }
  if (normalized === normalizeArabic("أين")) {
    dialectData.egyptian = { spelling: "فين", pronunciation: "feen", meaning: "where" };
    dialectData.levantine = { spelling: "وين", pronunciation: "weyn", meaning: "where" };
  }
  if (normalized === normalizeArabic("ماذا")) {
    dialectData.egyptian = { spelling: "ايه", pronunciation: "eh", meaning: "what" };
    dialectData.levantine = { spelling: "شو", pronunciation: "shu", meaning: "what" };
  }
  if (normalized === normalizeArabic("أريد")) {
    dialectData.egyptian = { spelling: "عايز", pronunciation: "'aayez", meaning: "want" };
    dialectData.levantine = { spelling: "بدي", pronunciation: "biddi", meaning: "want" };
  }
  
  return (["quran", "msa", "egyptian", "levantine"] as DialectType[]).map((dialect) => ({
    dialect,
    spelling: dialectData[dialect].spelling,
    pronunciation: dialectData[dialect].pronunciation,
    meaning: dialectData[dialect].meaning,
    confidence: dialectData[dialect].spelling ? "high" : "na",
  }));
}

export class MemStorage implements IStorage {
  private savedWords: Map<string, SavedWord>;
  private quickAnalysisCache: Map<string, QuickAnalysis>;
  private deepAnalysisCache: Map<string, DeepAnalysis>;

  constructor() {
    this.savedWords = new Map();
    this.quickAnalysisCache = new Map();
    this.deepAnalysisCache = new Map();
  }

  async getSavedWords(): Promise<SavedWord[]> {
    return Array.from(this.savedWords.values()).sort(
      (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
    );
  }

  async getSavedWord(id: string): Promise<SavedWord | undefined> {
    return this.savedWords.get(id);
  }

  async getSavedWordByNormalizedForm(normalizedForm: string): Promise<SavedWord | undefined> {
    return Array.from(this.savedWords.values()).find(
      (w) => w.normalizedForm === normalizedForm
    );
  }

  async createSavedWord(word: InsertSavedWord): Promise<SavedWord> {
    const existing = await this.getSavedWordByNormalizedForm(word.normalizedForm);
    if (existing) {
      existing.lookupCount += 1;
      return existing;
    }

    const id = randomUUID();
    const savedWord: SavedWord = {
      ...word,
      id,
      lookupCount: 1,
      savedAt: new Date().toISOString(),
    };
    this.savedWords.set(id, savedWord);
    return savedWord;
  }

  async deleteSavedWord(id: string): Promise<boolean> {
    return this.savedWords.delete(id);
  }

  async incrementLookupCount(id: string): Promise<void> {
    const word = this.savedWords.get(id);
    if (word) {
      word.lookupCount += 1;
    }
  }

  async getCachedQuickAnalysis(normalizedForm: string): Promise<QuickAnalysis | undefined> {
    return this.quickAnalysisCache.get(normalizedForm);
  }

  async cacheQuickAnalysis(analysis: QuickAnalysis): Promise<void> {
    this.quickAnalysisCache.set(analysis.normalizedForm, analysis);
  }

  async getCachedDeepAnalysis(normalizedForm: string): Promise<DeepAnalysis | undefined> {
    return this.deepAnalysisCache.get(normalizedForm);
  }

  async cacheDeepAnalysis(analysis: DeepAnalysis): Promise<void> {
    this.deepAnalysisCache.set(analysis.normalizedForm, analysis);
  }
}

export const storage = new MemStorage();

export function analyzeQuick(text: string, context: DialectType): QuickAnalysis {
  const surfaceForm = text.trim();
  const normalizedForm = normalizeArabic(surfaceForm);
  const romanization = romanizeArabic(surfaceForm);
  const detectedDialects = detectDialects(surfaceForm, context);
  const primaryMeaning = getMeaning(surfaceForm);
  const hasTashkeelPresent = hasTashkeel(surfaceForm);

  return {
    surfaceForm,
    normalizedForm,
    romanization,
    primaryMeaning,
    detectedDialects,
    hasTashkeel: hasTashkeelPresent,
  };
}

export function analyzeDeep(text: string, context: DialectType): DeepAnalysis {
  const surfaceForm = text.trim();
  const normalizedForm = normalizeArabic(surfaceForm);
  const hasTashkeelPresent = hasTashkeel(surfaceForm);
  const comparisons = getDialectComparisons(surfaceForm);

  let usageNotes: string | null = null;
  const detectedDialects = detectDialects(surfaceForm, context);
  
  if (detectedDialects.includes("quran")) {
    usageNotes = "This word appears in Classical Arabic and Quranic texts. It carries formal, literary connotations.";
  } else if (detectedDialects.includes("egyptian")) {
    usageNotes = "This is a colloquial Egyptian expression. Common in everyday speech across Egypt.";
  } else if (detectedDialects.includes("levantine")) {
    usageNotes = "This is a Levantine dialect word used across Syria, Lebanon, Jordan, and Palestine.";
  } else {
    usageNotes = "This is a Modern Standard Arabic word used in formal writing and media across the Arab world.";
  }

  return {
    surfaceForm,
    normalizedForm,
    comparisons,
    tashkeelAnalysis: {
      present: hasTashkeelPresent,
      details: hasTashkeelPresent
        ? "Diacritical marks (tashkeel) are present, indicating precise vowel pronunciation."
        : null,
    },
    usageNotes,
  };
}
