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
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .trim();
}

function hasTashkeel(text: string): boolean {
  return /[\u064B-\u0652\u0670]/.test(text);
}

const specialWords: Record<string, string> = {
  "الله": "Allah",
  "اله": "ilah (god)",
  "رب": "Rabb (Lord)",
  "محمد": "Muhammad",
  "قران": "Quran",
  "القران": "al-Quran",
  "اسلام": "Islam",
  "الاسلام": "al-Islam",
  "مسلم": "Muslim",
  "سلام": "salaam (peace)",
  "السلام": "as-salaam",
  "رحمن": "Rahman (Most Merciful)",
  "الرحمن": "ar-Rahman",
  "رحيم": "Raheem (Most Compassionate)",
  "الرحيم": "ar-Raheem",
  "بسم": "bismillah (in the name of)",
};

function romanizeArabic(text: string): string {
  const normalized = normalizeArabic(text);
  
  if (specialWords[normalized]) {
    return specialWords[normalized];
  }
  
  const romanization: Record<string, string> = {
    "ا": "a", "أ": "'a", "إ": "'i", "آ": "aa", "ب": "b", "ت": "t", "ث": "th",
    "ج": "j", "ح": "H", "خ": "kh", "د": "d", "ذ": "dh", "ر": "r", "ز": "z",
    "س": "s", "ش": "sh", "ص": "S", "ض": "D", "ط": "T", "ظ": "DH",
    "ع": "'a", "غ": "gh", "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m",
    "ن": "n", "ه": "h", "ة": "ah", "و": "w", "ي": "y", "ى": "a",
    "ء": "'", "ئ": "'i", "ؤ": "'u",
  };
  
  let result = "";
  const chars = Array.from(normalized);
  
  for (let i = 0; i < chars.length; i++) {
    const char = chars[i];
    if (romanization[char]) {
      if (char === "ا" && i === 0) {
        result += "a";
      } else if (char === "ا" && i > 0) {
        result += "a";
      } else if (char === "ل" && i > 0 && chars[i-1] === "ا" && i === 1) {
        result += "l-";
      } else {
        result += romanization[char];
      }
    } else if (char === " ") {
      result += " ";
    }
  }
  
  result = result.replace(/^al-/, "al-");
  result = result.replace(/aa+/g, "aa");
  
  return result || romanizeBasic(text);
}

function romanizeBasic(text: string): string {
  const romanization: Record<string, string> = {
    "ا": "a", "أ": "a", "إ": "i", "آ": "aa", "ب": "b", "ت": "t", "ث": "th",
    "ج": "j", "ح": "h", "خ": "kh", "د": "d", "ذ": "dh", "ر": "r", "ز": "z",
    "س": "s", "ش": "sh", "ص": "s", "ض": "d", "ط": "t", "ظ": "z",
    "ع": "a", "غ": "gh", "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m",
    "ن": "n", "ه": "h", "ة": "a", "و": "w", "ي": "y", "ى": "a",
    "ء": "", "ئ": "y", "ؤ": "w",
  };
  
  let result = "";
  for (const char of text) {
    if (romanization[char]) {
      result += romanization[char];
    } else if (/[\u064B-\u0652\u0670\u0640]/.test(char)) {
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
  const quranicMarkers = ["الذين", "ان", "الله", "رب", "قل", "يوم", "رحمن", "رحيم", "بسم"];
  
  if (context !== "auto") {
    dialects.push(context);
  }
  
  if (egyptianMarkers.some(m => normalized.includes(normalizeArabic(m)))) {
    if (!dialects.includes("egyptian")) dialects.push("egyptian");
  }
  if (levantineMarkers.some(m => normalized.includes(normalizeArabic(m)))) {
    if (!dialects.includes("levantine")) dialects.push("levantine");
  }
  if (quranicMarkers.some(m => normalized.includes(normalizeArabic(m)))) {
    if (!dialects.includes("quran")) dialects.push("quran");
  }
  
  if (dialects.length === 0) {
    dialects.push("msa");
  }
  
  return dialects;
}

const wordMeanings: Record<string, { meaning: string; dialects: DialectType[]; romanization?: string }> = {
  "الله": { meaning: "God, Allah", dialects: ["msa", "quran", "egyptian", "levantine"], romanization: "Allah" },
  "اله": { meaning: "god, deity", dialects: ["msa", "quran"], romanization: "ilah" },
  "رب": { meaning: "Lord, master", dialects: ["msa", "quran"], romanization: "Rabb" },
  "الرب": { meaning: "the Lord", dialects: ["msa", "quran"], romanization: "ar-Rabb" },
  "رحمن": { meaning: "Most Merciful", dialects: ["quran"], romanization: "Rahman" },
  "الرحمن": { meaning: "The Most Merciful", dialects: ["quran"], romanization: "ar-Rahman" },
  "رحيم": { meaning: "Most Compassionate", dialects: ["quran"], romanization: "Raheem" },
  "الرحيم": { meaning: "The Most Compassionate", dialects: ["quran"], romanization: "ar-Raheem" },
  "بسم": { meaning: "in the name of", dialects: ["quran"], romanization: "bismi" },
  "قران": { meaning: "Quran, recitation", dialects: ["quran"], romanization: "Quran" },
  "كتاب": { meaning: "book", dialects: ["msa", "quran"], romanization: "kitaab" },
  "الكتاب": { meaning: "the Book", dialects: ["msa", "quran"], romanization: "al-kitaab" },
  "بيت": { meaning: "house, home", dialects: ["msa", "egyptian", "levantine"], romanization: "bayt" },
  "ماء": { meaning: "water", dialects: ["msa", "quran"], romanization: "maa'" },
  "مويه": { meaning: "water (colloquial)", dialects: ["egyptian"], romanization: "moyya" },
  "ميه": { meaning: "water (Egyptian)", dialects: ["egyptian"], romanization: "mayya" },
  "شمس": { meaning: "sun", dialects: ["msa", "quran"], romanization: "shams" },
  "الشمس": { meaning: "the sun", dialects: ["msa", "quran"], romanization: "ash-shams" },
  "قمر": { meaning: "moon", dialects: ["msa", "quran"], romanization: "qamar" },
  "القمر": { meaning: "the moon", dialects: ["msa", "quran"], romanization: "al-qamar" },
  "كبير": { meaning: "big, large, great", dialects: ["msa", "egyptian", "levantine"], romanization: "kabeer" },
  "صغير": { meaning: "small, little", dialects: ["msa", "egyptian", "levantine"], romanization: "sagheer" },
  "جميل": { meaning: "beautiful", dialects: ["msa"], romanization: "jameel" },
  "حلو": { meaning: "sweet, nice, beautiful", dialects: ["egyptian", "levantine"], romanization: "helw" },
  "كويس": { meaning: "good, fine", dialects: ["egyptian"], romanization: "kuwayyis" },
  "منيح": { meaning: "good (Levantine)", dialects: ["levantine"], romanization: "mneeh" },
  "عايز": { meaning: "want (Egyptian)", dialects: ["egyptian"], romanization: "'aayiz" },
  "بدي": { meaning: "want (Levantine)", dialects: ["levantine"], romanization: "biddi" },
  "فين": { meaning: "where (Egyptian)", dialects: ["egyptian"], romanization: "feen" },
  "وين": { meaning: "where (Levantine)", dialects: ["levantine"], romanization: "weyn" },
  "ايه": { meaning: "what (Egyptian)", dialects: ["egyptian"], romanization: "eih" },
  "شو": { meaning: "what (Levantine)", dialects: ["levantine"], romanization: "shu" },
  "السلام": { meaning: "peace, the peace", dialects: ["msa", "quran"], romanization: "as-salaam" },
  "سلام": { meaning: "peace", dialects: ["msa", "quran"], romanization: "salaam" },
  "عليكم": { meaning: "upon you", dialects: ["msa", "quran"], romanization: "'alaykum" },
  "مرحبا": { meaning: "hello", dialects: ["msa", "levantine"], romanization: "marhaba" },
  "اهلا": { meaning: "hello, welcome", dialects: ["msa", "egyptian", "levantine"], romanization: "ahlan" },
  "شكرا": { meaning: "thank you", dialects: ["msa", "egyptian", "levantine"], romanization: "shukran" },
  "يوم": { meaning: "day", dialects: ["msa", "quran"], romanization: "yawm" },
  "ليل": { meaning: "night", dialects: ["msa", "quran"], romanization: "layl" },
  "الليل": { meaning: "the night", dialects: ["msa", "quran"], romanization: "al-layl" },
  "صباح": { meaning: "morning", dialects: ["msa", "egyptian", "levantine"], romanization: "sabaah" },
  "مساء": { meaning: "evening", dialects: ["msa"], romanization: "masaa'" },
  "خير": { meaning: "good, goodness", dialects: ["msa", "quran"], romanization: "khayr" },
  "نور": { meaning: "light", dialects: ["msa", "quran"], romanization: "noor" },
  "النور": { meaning: "the light", dialects: ["msa", "quran"], romanization: "an-noor" },
  "حب": { meaning: "love", dialects: ["msa", "egyptian", "levantine"], romanization: "hubb" },
  "قلب": { meaning: "heart", dialects: ["msa", "quran"], romanization: "qalb" },
  "انا": { meaning: "I, me", dialects: ["msa", "egyptian", "levantine"], romanization: "ana" },
  "انت": { meaning: "you (masculine)", dialects: ["msa", "egyptian", "levantine"], romanization: "anta/inta" },
  "انتي": { meaning: "you (feminine)", dialects: ["msa", "egyptian", "levantine"], romanization: "anti/inti" },
  "هو": { meaning: "he, it", dialects: ["msa", "egyptian", "levantine"], romanization: "huwa" },
  "هي": { meaning: "she, it", dialects: ["msa", "egyptian", "levantine"], romanization: "hiya" },
  "نحن": { meaning: "we", dialects: ["msa"], romanization: "nahnu" },
  "احنا": { meaning: "we (Egyptian)", dialects: ["egyptian"], romanization: "ihna" },
  "هم": { meaning: "they", dialects: ["msa"], romanization: "hum" },
  "الذين": { meaning: "those who, which", dialects: ["quran", "msa"], romanization: "alladhina" },
  "الذي": { meaning: "who, which (masculine)", dialects: ["msa", "quran"], romanization: "alladhi" },
  "التي": { meaning: "who, which (feminine)", dialects: ["msa", "quran"], romanization: "allati" },
  "من": { meaning: "from, who", dialects: ["msa", "quran"], romanization: "min/man" },
  "في": { meaning: "in, at", dialects: ["msa", "quran"], romanization: "fi" },
  "على": { meaning: "on, upon", dialects: ["msa", "quran"], romanization: "'ala" },
  "الى": { meaning: "to, towards", dialects: ["msa", "quran"], romanization: "ila" },
  "مع": { meaning: "with", dialects: ["msa", "quran"], romanization: "ma'a" },
  "عن": { meaning: "about, from", dialects: ["msa", "quran"], romanization: "'an" },
  "ان": { meaning: "that, indeed", dialects: ["msa", "quran"], romanization: "inna/anna" },
  "لا": { meaning: "no, not", dialects: ["msa", "quran"], romanization: "la" },
  "ما": { meaning: "what, not", dialects: ["msa", "quran"], romanization: "ma" },
  "هذا": { meaning: "this (masculine)", dialects: ["msa"], romanization: "hadha" },
  "هذه": { meaning: "this (feminine)", dialects: ["msa"], romanization: "hadhihi" },
  "ده": { meaning: "this (Egyptian)", dialects: ["egyptian"], romanization: "da" },
  "دي": { meaning: "this (Egyptian, feminine)", dialects: ["egyptian"], romanization: "di" },
  "هيك": { meaning: "like this (Levantine)", dialects: ["levantine"], romanization: "heik" },
  "كذا": { meaning: "like this, so", dialects: ["msa"], romanization: "kadha" },
  "كده": { meaning: "like this (Egyptian)", dialects: ["egyptian"], romanization: "kida" },
};

function getMeaning(text: string): { meaning: string; romanization?: string } {
  const normalized = normalizeArabic(text);
  
  for (const [word, data] of Object.entries(wordMeanings)) {
    if (normalizeArabic(word) === normalized) {
      return { meaning: data.meaning, romanization: data.romanization };
    }
  }
  
  return { meaning: "meaning not in dictionary" };
}

function getDialectData(text: string): { meaning: string; romanization: string; dialects: DialectType[] } | null {
  const normalized = normalizeArabic(text);
  
  for (const [word, data] of Object.entries(wordMeanings)) {
    if (normalizeArabic(word) === normalized) {
      return {
        meaning: data.meaning,
        romanization: data.romanization || romanizeArabic(text),
        dialects: data.dialects,
      };
    }
  }
  return null;
}

function getDialectComparisons(text: string): DeepAnalysis["comparisons"] {
  const normalized = normalizeArabic(text);
  const romanized = romanizeArabic(text);
  const dictData = getDialectData(text);
  
  const dialectData: Record<DialectType, { spelling: string; pronunciation: string; meaning: string; confidence: "high" | "medium" | "low" | "na" }> = {
    quran: { spelling: text, pronunciation: dictData?.romanization || romanized, meaning: dictData?.meaning || "", confidence: dictData?.dialects.includes("quran") ? "high" : "low" },
    msa: { spelling: text, pronunciation: dictData?.romanization || romanized, meaning: dictData?.meaning || "", confidence: dictData?.dialects.includes("msa") ? "high" : "medium" },
    egyptian: { spelling: text, pronunciation: dictData?.romanization || romanized, meaning: dictData?.meaning || "", confidence: dictData?.dialects.includes("egyptian") ? "high" : "low" },
    levantine: { spelling: text, pronunciation: dictData?.romanization || romanized, meaning: dictData?.meaning || "", confidence: dictData?.dialects.includes("levantine") ? "high" : "low" },
    auto: { spelling: "", pronunciation: "", meaning: "", confidence: "na" },
  };
  
  if (normalized === normalizeArabic("ماء") || normalized === normalizeArabic("الماء")) {
    dialectData.egyptian = { spelling: "ميه", pronunciation: "mayya", meaning: "water", confidence: "high" };
    dialectData.levantine = { spelling: "موي", pronunciation: "moyy", meaning: "water", confidence: "high" };
  }
  if (normalized === normalizeArabic("جميل")) {
    dialectData.egyptian = { spelling: "حلو", pronunciation: "helw", meaning: "beautiful, nice", confidence: "high" };
    dialectData.levantine = { spelling: "حلو", pronunciation: "helu", meaning: "beautiful, nice", confidence: "high" };
  }
  if (normalized === normalizeArabic("أين") || normalized === normalizeArabic("اين")) {
    dialectData.msa = { spelling: "أين", pronunciation: "ayna", meaning: "where", confidence: "high" };
    dialectData.egyptian = { spelling: "فين", pronunciation: "feen", meaning: "where", confidence: "high" };
    dialectData.levantine = { spelling: "وين", pronunciation: "weyn", meaning: "where", confidence: "high" };
  }
  if (normalized === normalizeArabic("ماذا")) {
    dialectData.msa = { spelling: "ماذا", pronunciation: "madha", meaning: "what", confidence: "high" };
    dialectData.egyptian = { spelling: "ايه", pronunciation: "eih", meaning: "what", confidence: "high" };
    dialectData.levantine = { spelling: "شو", pronunciation: "shu", meaning: "what", confidence: "high" };
  }
  if (normalized === normalizeArabic("أريد") || normalized === normalizeArabic("اريد")) {
    dialectData.msa = { spelling: "أريد", pronunciation: "uriid", meaning: "I want", confidence: "high" };
    dialectData.egyptian = { spelling: "عايز", pronunciation: "'aayiz", meaning: "want", confidence: "high" };
    dialectData.levantine = { spelling: "بدي", pronunciation: "biddi", meaning: "want", confidence: "high" };
  }
  
  return (["quran", "msa", "egyptian", "levantine"] as DialectType[]).map((dialect) => ({
    dialect,
    spelling: dialectData[dialect].spelling,
    pronunciation: dialectData[dialect].pronunciation,
    meaning: dialectData[dialect].meaning,
    confidence: dialectData[dialect].confidence,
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
  const dictData = getMeaning(surfaceForm);
  const romanization = dictData.romanization || romanizeArabic(surfaceForm);
  const detectedDialects = detectDialects(surfaceForm, context);
  const hasTashkeelPresent = hasTashkeel(surfaceForm);

  return {
    surfaceForm,
    normalizedForm,
    romanization,
    primaryMeaning: dictData.meaning,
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
