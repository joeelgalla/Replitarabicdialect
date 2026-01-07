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
  let normalized = text
    .replace(/[\u064B-\u0652]/g, "")
    .replace(/\u0670/g, "")
    .replace(/\u0640/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ٰ/g, "ا")
    .replace(/ـ/g, "")
    .trim();
  
  return normalized;
}

function hasTashkeel(text: string): boolean {
  return /[\u064B-\u0652\u0670]/.test(text);
}

const buckwalterMap: Record<string, string> = {
  "ء": "'", "آ": "|", "أ": ">", "ؤ": "&", "إ": "<", "ئ": "}",
  "ا": "A", "ب": "b", "ة": "p", "ت": "t", "ث": "v", "ج": "j",
  "ح": "H", "خ": "x", "د": "d", "ذ": "*", "ر": "r", "ز": "z",
  "س": "s", "ش": "$", "ص": "S", "ض": "D", "ط": "T", "ظ": "Z",
  "ع": "E", "غ": "g", "ف": "f", "ق": "q", "ك": "k", "ل": "l",
  "م": "m", "ن": "n", "ه": "h", "و": "w", "ى": "Y", "ي": "y",
};

const readableRomanization: Record<string, string> = {
  "ا": "a", "أ": "a", "إ": "i", "آ": "aa", "ٱ": "a",
  "ب": "b", "ت": "t", "ث": "th", "ج": "j", "ح": "h", "خ": "kh",
  "د": "d", "ذ": "dh", "ر": "r", "ز": "z", "س": "s", "ش": "sh",
  "ص": "s", "ض": "d", "ط": "t", "ظ": "z", "ع": "'", "غ": "gh",
  "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m", "ن": "n",
  "ه": "h", "ة": "a", "و": "w", "ي": "y", "ى": "a",
  "ء": "'", "ؤ": "'", "ئ": "'",
};

const sunLetters = ["ت", "ث", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ل", "ن"];

function romanize(text: string): string {
  const normalized = normalizeArabic(text);
  
  if (specialRomanizations[normalized]) {
    return specialRomanizations[normalized];
  }
  
  let result = "";
  const chars = normalized.split("");
  
  for (let i = 0; i < chars.length; i++) {
    const char = chars[i];
    const nextChar = chars[i + 1];
    const prevChar = chars[i - 1];
    
    if (char === "ا" && prevChar === "ل" && i === 2 && chars[0] === "ا") {
      continue;
    }
    
    if (char === "ا" && i === 0 && nextChar === "ل") {
      const letterAfterLam = chars[i + 2];
      if (letterAfterLam && sunLetters.includes(letterAfterLam)) {
        result += "a" + readableRomanization[letterAfterLam] + "-";
        i += 1;
        continue;
      } else {
        result += "al-";
        i += 1;
        continue;
      }
    }
    
    if (char === "ل" && prevChar === "ا" && i === 1) {
      continue;
    }
    
    if (readableRomanization[char]) {
      if (char === "ا" && i > 0 && prevChar !== " ") {
        result += "a";
      } else if (char === "ا" && i === 0) {
        result += "a";
      } else {
        result += readableRomanization[char];
      }
    } else if (char === " ") {
      result += " ";
    }
  }
  
  result = result
    .replace(/aa+/g, "aa")
    .replace(/-+/g, "-")
    .replace(/^-/, "")
    .replace(/-$/, "");
  
  return result || text;
}

const specialRomanizations: Record<string, string> = {
  "الله": "Allah",
  "اله": "ilah",
  "رب": "rabb",
  "الرب": "ar-rabb",
  "محمد": "Muhammad",
  "احمد": "Ahmad",
  "علي": "Ali",
  "عمر": "Umar",
  "ابراهيم": "Ibrahim",
  "اسماعيل": "Ismail",
  "يوسف": "Yusuf",
  "موسى": "Musa",
  "عيسى": "Isa",
  "مريم": "Maryam",
  "قران": "Quran",
  "القران": "al-Quran",
  "اسلام": "Islam",
  "الاسلام": "al-Islam",
  "مسلم": "Muslim",
  "سلام": "salaam",
  "السلام": "as-salaam",
  "رحمن": "Rahman",
  "الرحمن": "ar-Rahman",
  "رحيم": "Raheem",
  "الرحيم": "ar-Raheem",
  "بسم": "bismi",
  "شكرا": "shukran",
  "مرحبا": "marhaba",
  "اهلا": "ahlan",
  "صباح": "sabah",
  "مساء": "masa",
  "خير": "khayr",
  "نور": "noor",
  "حب": "hubb",
  "قلب": "qalb",
};

interface WordEntry {
  meaning: string;
  romanization: string;
  dialects: DialectType[];
  root?: string;
}

const dictionary: Record<string, WordEntry> = {
  "الله": { meaning: "God, Allah", romanization: "Allah", dialects: ["msa", "quran", "egyptian", "levantine"] },
  "اله": { meaning: "god, deity", romanization: "ilah", dialects: ["msa", "quran"] },
  "رب": { meaning: "Lord, master, sustainer", romanization: "rabb", dialects: ["msa", "quran"] },
  "الرب": { meaning: "the Lord", romanization: "ar-rabb", dialects: ["msa", "quran"] },
  "رحمن": { meaning: "Most Merciful, Most Gracious", romanization: "Rahman", dialects: ["quran"] },
  "الرحمن": { meaning: "The Most Merciful", romanization: "ar-Rahman", dialects: ["quran"] },
  "رحيم": { meaning: "Most Compassionate, Most Merciful", romanization: "Raheem", dialects: ["quran"] },
  "الرحيم": { meaning: "The Most Compassionate", romanization: "ar-Raheem", dialects: ["quran"] },
  "بسم": { meaning: "in the name of", romanization: "bismi", dialects: ["quran", "msa"] },
  "الحمد": { meaning: "praise, thanks", romanization: "al-hamd", dialects: ["quran", "msa"] },
  "حمد": { meaning: "praise", romanization: "hamd", dialects: ["msa", "quran"] },
  "لله": { meaning: "to/for God", romanization: "lillah", dialects: ["quran", "msa"] },
  "العالمين": { meaning: "the worlds, all creation", romanization: "al-'aalameen", dialects: ["quran"] },
  "عالم": { meaning: "world, scholar", romanization: "'aalam", dialects: ["msa"] },
  "مالك": { meaning: "owner, master, king", romanization: "maalik", dialects: ["quran", "msa"] },
  "يوم": { meaning: "day", romanization: "yawm", dialects: ["msa", "quran"] },
  "الدين": { meaning: "the religion, the judgment", romanization: "ad-deen", dialects: ["quran", "msa"] },
  "دين": { meaning: "religion, faith", romanization: "deen", dialects: ["msa", "quran"] },
  "اياك": { meaning: "You alone", romanization: "iyyaaka", dialects: ["quran"] },
  "نعبد": { meaning: "we worship", romanization: "na'budu", dialects: ["quran"] },
  "عبد": { meaning: "servant, slave, worshipper", romanization: "'abd", dialects: ["msa", "quran"] },
  "نستعين": { meaning: "we seek help", romanization: "nasta'een", dialects: ["quran"] },
  "اهدنا": { meaning: "guide us", romanization: "ihdinaa", dialects: ["quran"] },
  "هدى": { meaning: "guidance", romanization: "huda", dialects: ["quran", "msa"] },
  "صراط": { meaning: "path, way", romanization: "siraat", dialects: ["quran"] },
  "الصراط": { meaning: "the path", romanization: "as-siraat", dialects: ["quran"] },
  "المستقيم": { meaning: "the straight", romanization: "al-mustaqeem", dialects: ["quran"] },
  "مستقيم": { meaning: "straight, upright", romanization: "mustaqeem", dialects: ["quran", "msa"] },
  "الذين": { meaning: "those who", romanization: "alladhina", dialects: ["quran", "msa"] },
  "انعمت": { meaning: "You bestowed favor", romanization: "an'amta", dialects: ["quran"] },
  "عليهم": { meaning: "upon them", romanization: "'alayhim", dialects: ["msa", "quran"] },
  "غير": { meaning: "other than, not", romanization: "ghayr", dialects: ["msa", "quran"] },
  "المغضوب": { meaning: "those who earned anger", romanization: "al-maghdoob", dialects: ["quran"] },
  "الضالين": { meaning: "those who went astray", romanization: "ad-daalleen", dialects: ["quran"] },
  "امين": { meaning: "amen, so be it", romanization: "ameen", dialects: ["msa", "quran", "egyptian", "levantine"] },
  
  "كتاب": { meaning: "book", romanization: "kitaab", dialects: ["msa", "quran"] },
  "الكتاب": { meaning: "the Book", romanization: "al-kitaab", dialects: ["msa", "quran"] },
  "قران": { meaning: "Quran, recitation", romanization: "Quran", dialects: ["quran", "msa"] },
  "القران": { meaning: "The Quran", romanization: "al-Quran", dialects: ["quran", "msa"] },
  "ايه": { meaning: "verse, sign", romanization: "aaya", dialects: ["quran", "msa"] },
  "سوره": { meaning: "chapter (of Quran)", romanization: "suura", dialects: ["quran", "msa"] },
  
  "بيت": { meaning: "house, home", romanization: "bayt", dialects: ["msa", "egyptian", "levantine"] },
  "البيت": { meaning: "the house", romanization: "al-bayt", dialects: ["msa"] },
  "ماء": { meaning: "water", romanization: "maa'", dialects: ["msa", "quran"] },
  "الماء": { meaning: "the water", romanization: "al-maa'", dialects: ["msa", "quran"] },
  "ميه": { meaning: "water", romanization: "mayya", dialects: ["egyptian"] },
  "موي": { meaning: "water", romanization: "moyy", dialects: ["levantine"] },
  "شمس": { meaning: "sun", romanization: "shams", dialects: ["msa", "quran"] },
  "الشمس": { meaning: "the sun", romanization: "ash-shams", dialects: ["msa", "quran"] },
  "قمر": { meaning: "moon", romanization: "qamar", dialects: ["msa", "quran"] },
  "القمر": { meaning: "the moon", romanization: "al-qamar", dialects: ["msa", "quran"] },
  "ارض": { meaning: "earth, land", romanization: "ard", dialects: ["msa", "quran"] },
  "الارض": { meaning: "the earth", romanization: "al-ard", dialects: ["msa", "quran"] },
  "سماء": { meaning: "sky, heaven", romanization: "samaa'", dialects: ["msa", "quran"] },
  "السماء": { meaning: "the sky", romanization: "as-samaa'", dialects: ["msa", "quran"] },
  "نار": { meaning: "fire", romanization: "naar", dialects: ["msa", "quran"] },
  "النار": { meaning: "the Fire (Hell)", romanization: "an-naar", dialects: ["quran"] },
  "جنه": { meaning: "garden, paradise", romanization: "janna", dialects: ["quran", "msa"] },
  "الجنه": { meaning: "Paradise", romanization: "al-janna", dialects: ["quran"] },
  
  "كبير": { meaning: "big, great", romanization: "kabeer", dialects: ["msa", "egyptian", "levantine"] },
  "صغير": { meaning: "small, little", romanization: "sagheer", dialects: ["msa", "egyptian", "levantine"] },
  "جميل": { meaning: "beautiful", romanization: "jameel", dialects: ["msa"] },
  "حلو": { meaning: "sweet, nice, beautiful", romanization: "hilw", dialects: ["egyptian", "levantine"] },
  "كويس": { meaning: "good, fine", romanization: "kuwayyis", dialects: ["egyptian"] },
  "منيح": { meaning: "good", romanization: "mneeh", dialects: ["levantine"] },
  "جديد": { meaning: "new", romanization: "jadeed", dialects: ["msa", "egyptian", "levantine"] },
  "قديم": { meaning: "old, ancient", romanization: "qadeem", dialects: ["msa"] },
  "طويل": { meaning: "tall, long", romanization: "taweel", dialects: ["msa", "egyptian", "levantine"] },
  "قصير": { meaning: "short", romanization: "qaseer", dialects: ["msa", "egyptian", "levantine"] },
  "سهل": { meaning: "easy", romanization: "sahl", dialects: ["msa", "egyptian", "levantine"] },
  "صعب": { meaning: "difficult", romanization: "sa'b", dialects: ["msa", "egyptian", "levantine"] },
  "قوي": { meaning: "strong", romanization: "qawiyy", dialects: ["msa", "egyptian", "levantine"] },
  "ضعيف": { meaning: "weak", romanization: "da'eef", dialects: ["msa"] },
  
  "انا": { meaning: "I, me", romanization: "ana", dialects: ["msa", "egyptian", "levantine"] },
  "انت": { meaning: "you (m.)", romanization: "anta/inta", dialects: ["msa", "egyptian", "levantine"] },
  "انتي": { meaning: "you (f.)", romanization: "anti/inti", dialects: ["msa", "egyptian", "levantine"] },
  "هو": { meaning: "he, it", romanization: "huwa", dialects: ["msa", "egyptian", "levantine"] },
  "هي": { meaning: "she, it", romanization: "hiya", dialects: ["msa", "egyptian", "levantine"] },
  "نحن": { meaning: "we", romanization: "nahnu", dialects: ["msa"] },
  "احنا": { meaning: "we", romanization: "ihna", dialects: ["egyptian", "levantine"] },
  "انتم": { meaning: "you (pl.)", romanization: "antum", dialects: ["msa"] },
  "هم": { meaning: "they", romanization: "hum", dialects: ["msa"] },
  "هذا": { meaning: "this (m.)", romanization: "hadha", dialects: ["msa"] },
  "هذه": { meaning: "this (f.)", romanization: "hadhihi", dialects: ["msa"] },
  "ذلك": { meaning: "that (m.)", romanization: "dhaalika", dialects: ["msa", "quran"] },
  "تلك": { meaning: "that (f.)", romanization: "tilka", dialects: ["msa", "quran"] },
  "ده": { meaning: "this (m.)", romanization: "da", dialects: ["egyptian"] },
  "دي": { meaning: "this (f.)", romanization: "di", dialects: ["egyptian"] },
  "هاد": { meaning: "this", romanization: "haad", dialects: ["levantine"] },
  "هيك": { meaning: "like this", romanization: "heik", dialects: ["levantine"] },
  "كده": { meaning: "like this", romanization: "kida", dialects: ["egyptian"] },
  
  "من": { meaning: "from, who", romanization: "min/man", dialects: ["msa", "quran"] },
  "في": { meaning: "in, at", romanization: "fi", dialects: ["msa", "quran"] },
  "على": { meaning: "on, upon", romanization: "'ala", dialects: ["msa", "quran"] },
  "الى": { meaning: "to, towards", romanization: "ila", dialects: ["msa", "quran"] },
  "مع": { meaning: "with", romanization: "ma'a", dialects: ["msa", "quran"] },
  "عن": { meaning: "about, from", romanization: "'an", dialects: ["msa", "quran"] },
  "بين": { meaning: "between", romanization: "bayna", dialects: ["msa", "quran"] },
  "قبل": { meaning: "before", romanization: "qabla", dialects: ["msa", "quran"] },
  "بعد": { meaning: "after", romanization: "ba'da", dialects: ["msa", "quran"] },
  "فوق": { meaning: "above", romanization: "fawqa", dialects: ["msa"] },
  "تحت": { meaning: "under, below", romanization: "tahta", dialects: ["msa"] },
  
  "ان": { meaning: "that, indeed", romanization: "inna/anna", dialects: ["msa", "quran"] },
  "لا": { meaning: "no, not", romanization: "la", dialects: ["msa", "quran"] },
  "ما": { meaning: "what, not", romanization: "ma", dialects: ["msa", "quran"] },
  "لم": { meaning: "did not", romanization: "lam", dialects: ["msa", "quran"] },
  "لن": { meaning: "will not", romanization: "lan", dialects: ["msa", "quran"] },
  "قد": { meaning: "indeed, already", romanization: "qad", dialects: ["msa", "quran"] },
  "اذا": { meaning: "if, when", romanization: "idha", dialects: ["msa", "quran"] },
  "لو": { meaning: "if (hypothetical)", romanization: "law", dialects: ["msa", "quran"] },
  "كل": { meaning: "all, every", romanization: "kull", dialects: ["msa", "quran"] },
  "بعض": { meaning: "some", romanization: "ba'd", dialects: ["msa", "quran"] },
  "اي": { meaning: "any, which", romanization: "ayy", dialects: ["msa", "quran"] },
  "كم": { meaning: "how many, how much", romanization: "kam", dialects: ["msa"] },
  "كيف": { meaning: "how", romanization: "kayfa", dialects: ["msa"] },
  "اين": { meaning: "where", romanization: "ayna", dialects: ["msa"] },
  "متى": { meaning: "when", romanization: "mata", dialects: ["msa"] },
  "لماذا": { meaning: "why", romanization: "limadha", dialects: ["msa"] },
  "ماذا": { meaning: "what", romanization: "madha", dialects: ["msa"] },
  
  "عايز": { meaning: "want (m.)", romanization: "'aayiz", dialects: ["egyptian"] },
  "عايزه": { meaning: "want (f.)", romanization: "'ayza", dialects: ["egyptian"] },
  "بدي": { meaning: "I want", romanization: "biddi", dialects: ["levantine"] },
  "فين": { meaning: "where", romanization: "feen", dialects: ["egyptian"] },
  "وين": { meaning: "where", romanization: "weyn", dialects: ["levantine"] },
  "ازاي": { meaning: "how", romanization: "izzay", dialects: ["egyptian"] },
  "كيفك": { meaning: "how are you", romanization: "kifak", dialects: ["levantine"] },
  "ازيك": { meaning: "how are you", romanization: "izzayyak", dialects: ["egyptian"] },
  "شو": { meaning: "what", romanization: "shu", dialects: ["levantine"] },
  "ليه": { meaning: "why", romanization: "leh", dialects: ["egyptian", "levantine"] },
  "مش": { meaning: "not", romanization: "mish", dialects: ["egyptian", "levantine"] },
  "بتاع": { meaning: "belonging to", romanization: "bitaa'", dialects: ["egyptian"] },
  "كتير": { meaning: "a lot, very", romanization: "kteer", dialects: ["levantine"] },
  "اوي": { meaning: "very", romanization: "awi", dialects: ["egyptian"] },
  "هلق": { meaning: "now", romanization: "halla'", dialects: ["levantine"] },
  "دلوقتي": { meaning: "now", romanization: "dilwa'ti", dialects: ["egyptian"] },
  
  "سلام": { meaning: "peace", romanization: "salaam", dialects: ["msa", "quran"] },
  "السلام": { meaning: "the peace", romanization: "as-salaam", dialects: ["msa", "quran"] },
  "عليكم": { meaning: "upon you", romanization: "'alaykum", dialects: ["msa", "quran"] },
  "مرحبا": { meaning: "hello, welcome", romanization: "marhaba", dialects: ["msa", "levantine"] },
  "اهلا": { meaning: "hello, welcome", romanization: "ahlan", dialects: ["msa", "egyptian", "levantine"] },
  "شكرا": { meaning: "thank you", romanization: "shukran", dialects: ["msa", "egyptian", "levantine"] },
  "عفوا": { meaning: "you're welcome, excuse me", romanization: "'afwan", dialects: ["msa"] },
  "من فضلك": { meaning: "please", romanization: "min fadlak", dialects: ["msa"] },
  "لو سمحت": { meaning: "please, excuse me", romanization: "law samaht", dialects: ["msa", "egyptian", "levantine"] },
  "اسف": { meaning: "sorry", romanization: "aasif", dialects: ["msa"] },
  "مع السلامه": { meaning: "goodbye", romanization: "ma'a as-salama", dialects: ["msa", "egyptian"] },
  "باي": { meaning: "bye", romanization: "bye", dialects: ["egyptian", "levantine"] },
  
  "نعم": { meaning: "yes", romanization: "na'am", dialects: ["msa"] },
  "ايوه": { meaning: "yes", romanization: "aywa", dialects: ["egyptian"] },
  "اه": { meaning: "yes", romanization: "eh", dialects: ["levantine"] },
  "لاء": { meaning: "no", romanization: "la'", dialects: ["egyptian", "levantine"] },
  
  "ليل": { meaning: "night", romanization: "layl", dialects: ["msa", "quran"] },
  "الليل": { meaning: "the night", romanization: "al-layl", dialects: ["msa", "quran"] },
  "نهار": { meaning: "daytime", romanization: "nahaar", dialects: ["msa", "quran"] },
  "صباح": { meaning: "morning", romanization: "sabaah", dialects: ["msa", "egyptian", "levantine"] },
  "مساء": { meaning: "evening", romanization: "masaa'", dialects: ["msa"] },
  "اسبوع": { meaning: "week", romanization: "usboo'", dialects: ["msa"] },
  "شهر": { meaning: "month", romanization: "shahr", dialects: ["msa"] },
  "سنه": { meaning: "year", romanization: "sana", dialects: ["msa", "egyptian", "levantine"] },
  
  "اكل": { meaning: "food, eating", romanization: "akl", dialects: ["msa", "egyptian", "levantine"] },
  "شرب": { meaning: "drinking", romanization: "shurb", dialects: ["msa"] },
  "خبز": { meaning: "bread", romanization: "khubz", dialects: ["msa"] },
  "عيش": { meaning: "bread, life", romanization: "'eish", dialects: ["egyptian"] },
  "لحم": { meaning: "meat", romanization: "lahm", dialects: ["msa"] },
  "سمك": { meaning: "fish", romanization: "samak", dialects: ["msa"] },
  "فاكهه": { meaning: "fruit", romanization: "faakiha", dialects: ["msa"] },
  "خضار": { meaning: "vegetables", romanization: "khudar", dialects: ["msa", "levantine"] },
  
  "رجل": { meaning: "man", romanization: "rajul", dialects: ["msa", "quran"] },
  "امراه": { meaning: "woman", romanization: "imra'a", dialects: ["msa", "quran"] },
  "ولد": { meaning: "boy, child", romanization: "walad", dialects: ["msa", "egyptian", "levantine"] },
  "بنت": { meaning: "girl, daughter", romanization: "bint", dialects: ["msa", "egyptian", "levantine"] },
  "اب": { meaning: "father", romanization: "ab", dialects: ["msa", "quran"] },
  "ام": { meaning: "mother", romanization: "umm", dialects: ["msa", "quran"] },
  "اخ": { meaning: "brother", romanization: "akh", dialects: ["msa", "quran"] },
  "اخت": { meaning: "sister", romanization: "ukht", dialects: ["msa", "quran"] },
  "ابن": { meaning: "son", romanization: "ibn", dialects: ["msa", "quran"] },
  "زوج": { meaning: "husband", romanization: "zawj", dialects: ["msa"] },
  "زوجه": { meaning: "wife", romanization: "zawja", dialects: ["msa"] },
  "عائله": { meaning: "family", romanization: "'aa'ila", dialects: ["msa"] },
  "صديق": { meaning: "friend (m.)", romanization: "sadeeq", dialects: ["msa"] },
  "صديقه": { meaning: "friend (f.)", romanization: "sadeeqa", dialects: ["msa"] },
  "صاحب": { meaning: "friend, companion", romanization: "saahib", dialects: ["msa", "egyptian"] },
  
  "حب": { meaning: "love", romanization: "hubb", dialects: ["msa"] },
  "قلب": { meaning: "heart", romanization: "qalb", dialects: ["msa", "quran"] },
  "نفس": { meaning: "soul, self", romanization: "nafs", dialects: ["msa", "quran"] },
  "عقل": { meaning: "mind, intellect", romanization: "'aql", dialects: ["msa"] },
  "روح": { meaning: "spirit, soul", romanization: "rooh", dialects: ["msa", "quran"] },
  "حياه": { meaning: "life", romanization: "hayaah", dialects: ["msa", "quran"] },
  "موت": { meaning: "death", romanization: "mawt", dialects: ["msa", "quran"] },
  "خير": { meaning: "good, goodness", romanization: "khayr", dialects: ["msa", "quran"] },
  "شر": { meaning: "evil", romanization: "sharr", dialects: ["msa", "quran"] },
  "حق": { meaning: "truth, right", romanization: "haqq", dialects: ["msa", "quran"] },
  "باطل": { meaning: "falsehood", romanization: "baatil", dialects: ["msa", "quran"] },
  "نور": { meaning: "light", romanization: "noor", dialects: ["msa", "quran"] },
  "ظلام": { meaning: "darkness", romanization: "zulaam", dialects: ["msa"] },
  "علم": { meaning: "knowledge, science", romanization: "'ilm", dialects: ["msa", "quran"] },
  "جهل": { meaning: "ignorance", romanization: "jahl", dialects: ["msa"] },
  
  "قال": { meaning: "he said", romanization: "qaala", dialects: ["msa", "quran"] },
  "قالت": { meaning: "she said", romanization: "qaalat", dialects: ["msa", "quran"] },
  "كان": { meaning: "was, he was", romanization: "kaana", dialects: ["msa", "quran"] },
  "يكون": { meaning: "to be, he is", romanization: "yakoon", dialects: ["msa", "quran"] },
  "عمل": { meaning: "work, action", romanization: "'amal", dialects: ["msa"] },
  "يعمل": { meaning: "he works, does", romanization: "ya'mal", dialects: ["msa"] },
  "ذهب": { meaning: "he went", romanization: "dhahaba", dialects: ["msa"] },
  "جاء": { meaning: "he came", romanization: "jaa'a", dialects: ["msa", "quran"] },
  "اخذ": { meaning: "he took", romanization: "akhadha", dialects: ["msa"] },
  "اعطى": { meaning: "he gave", romanization: "a'ta", dialects: ["msa", "quran"] },
  "راح": { meaning: "he went", romanization: "raah", dialects: ["egyptian", "levantine"] },
  "اجا": { meaning: "he came", romanization: "ija", dialects: ["levantine"] },
  
  "محمد": { meaning: "Muhammad (praised)", romanization: "Muhammad", dialects: ["msa", "quran"] },
  "احمد": { meaning: "Ahmad (most praised)", romanization: "Ahmad", dialects: ["msa", "quran"] },
  "علي": { meaning: "Ali (elevated)", romanization: "Ali", dialects: ["msa"] },
  "فاطمه": { meaning: "Fatima", romanization: "Fatima", dialects: ["msa"] },
  "عائشه": { meaning: "Aisha (alive)", romanization: "Aisha", dialects: ["msa"] },
  "ابراهيم": { meaning: "Ibrahim (Abraham)", romanization: "Ibrahim", dialects: ["msa", "quran"] },
  "موسى": { meaning: "Musa (Moses)", romanization: "Musa", dialects: ["msa", "quran"] },
  "عيسى": { meaning: "Isa (Jesus)", romanization: "Isa", dialects: ["msa", "quran"] },
  "مريم": { meaning: "Maryam (Mary)", romanization: "Maryam", dialects: ["msa", "quran"] },
  "يوسف": { meaning: "Yusuf (Joseph)", romanization: "Yusuf", dialects: ["msa", "quran"] },
  
  "مصر": { meaning: "Egypt", romanization: "Misr", dialects: ["msa", "egyptian"] },
  "سوريا": { meaning: "Syria", romanization: "Suriya", dialects: ["msa", "levantine"] },
  "لبنان": { meaning: "Lebanon", romanization: "Lubnaan", dialects: ["msa", "levantine"] },
  "فلسطين": { meaning: "Palestine", romanization: "Filasteen", dialects: ["msa", "levantine"] },
  "الاردن": { meaning: "Jordan", romanization: "al-Urdun", dialects: ["msa", "levantine"] },
  "العراق": { meaning: "Iraq", romanization: "al-'Iraq", dialects: ["msa"] },
  "السعوديه": { meaning: "Saudi Arabia", romanization: "as-Sa'udiyya", dialects: ["msa"] },
  "المغرب": { meaning: "Morocco", romanization: "al-Maghrib", dialects: ["msa"] },
  "تونس": { meaning: "Tunisia", romanization: "Tunis", dialects: ["msa"] },
  "الجزائر": { meaning: "Algeria", romanization: "al-Jaza'ir", dialects: ["msa"] },
  "القاهره": { meaning: "Cairo", romanization: "al-Qahira", dialects: ["msa", "egyptian"] },
  "دمشق": { meaning: "Damascus", romanization: "Dimashq", dialects: ["msa", "levantine"] },
  "بيروت": { meaning: "Beirut", romanization: "Bayrut", dialects: ["msa", "levantine"] },
  "القدس": { meaning: "Jerusalem", romanization: "al-Quds", dialects: ["msa"] },
  "مكه": { meaning: "Mecca", romanization: "Makka", dialects: ["msa", "quran"] },
  "المدينه": { meaning: "Medina", romanization: "al-Madina", dialects: ["msa", "quran"] },
};

function lookupWord(text: string): WordEntry | null {
  const normalized = normalizeArabic(text);
  
  if (dictionary[normalized]) {
    return dictionary[normalized];
  }
  
  for (const [word, entry] of Object.entries(dictionary)) {
    if (normalizeArabic(word) === normalized) {
      return entry;
    }
  }
  
  const withoutAl = normalized.replace(/^ال/, "");
  if (withoutAl !== normalized && dictionary[withoutAl]) {
    const entry = dictionary[withoutAl];
    return {
      ...entry,
      meaning: `the ${entry.meaning}`,
      romanization: `al-${entry.romanization}`,
    };
  }
  
  for (const [word, entry] of Object.entries(dictionary)) {
    const dictNorm = normalizeArabic(word);
    if (dictNorm === withoutAl) {
      return {
        ...entry,
        meaning: `the ${entry.meaning}`,
        romanization: `al-${entry.romanization}`,
      };
    }
  }
  
  return null;
}

function detectDialects(text: string, context: DialectType): DialectType[] {
  const normalized = normalizeArabic(text);
  const dialects: DialectType[] = [];
  
  const entry = lookupWord(text);
  if (entry) {
    return entry.dialects;
  }
  
  const egyptianMarkers = ["عايز", "فين", "ازيك", "كده", "ده", "دي", "ايه", "ليه", "مش", "بتاع", "اوي", "دلوقتي", "ازاي"];
  const levantineMarkers = ["شو", "كيفك", "هيك", "هلق", "منيح", "وين", "كتير", "هاي", "بدي", "هاد"];
  const quranicMarkers = ["الذين", "الله", "رب", "رحمن", "رحيم", "بسم", "الحمد", "صراط", "انعمت", "عليهم"];
  
  if (context !== "auto") {
    dialects.push(context);
  }
  
  for (const marker of egyptianMarkers) {
    if (normalized.includes(normalizeArabic(marker))) {
      if (!dialects.includes("egyptian")) dialects.push("egyptian");
      break;
    }
  }
  for (const marker of levantineMarkers) {
    if (normalized.includes(normalizeArabic(marker))) {
      if (!dialects.includes("levantine")) dialects.push("levantine");
      break;
    }
  }
  for (const marker of quranicMarkers) {
    if (normalized.includes(normalizeArabic(marker))) {
      if (!dialects.includes("quran")) dialects.push("quran");
      break;
    }
  }
  
  if (dialects.length === 0) {
    dialects.push("msa");
  }
  
  return dialects;
}

function getDialectComparisons(text: string): DeepAnalysis["comparisons"] {
  const entry = lookupWord(text);
  const romanized = entry?.romanization || romanize(text);
  const meaning = entry?.meaning || "";
  const entryDialects = entry?.dialects || [];
  
  const dialectData: Record<DialectType, { spelling: string; pronunciation: string; meaning: string; confidence: "high" | "medium" | "low" | "na" }> = {
    quran: { 
      spelling: text, 
      pronunciation: romanized, 
      meaning: meaning,
      confidence: entryDialects.includes("quran") ? "high" : "low" 
    },
    msa: { 
      spelling: text, 
      pronunciation: romanized, 
      meaning: meaning,
      confidence: entryDialects.includes("msa") ? "high" : "medium" 
    },
    egyptian: { 
      spelling: text, 
      pronunciation: romanized, 
      meaning: meaning,
      confidence: entryDialects.includes("egyptian") ? "high" : "low" 
    },
    levantine: { 
      spelling: text, 
      pronunciation: romanized, 
      meaning: meaning,
      confidence: entryDialects.includes("levantine") ? "high" : "low" 
    },
    auto: { spelling: "", pronunciation: "", meaning: "", confidence: "na" },
  };
  
  const normalized = normalizeArabic(text);
  
  if (normalized === normalizeArabic("ماء") || normalized === normalizeArabic("الماء")) {
    dialectData.egyptian = { spelling: "ميه", pronunciation: "mayya", meaning: "water", confidence: "high" };
    dialectData.levantine = { spelling: "موي", pronunciation: "moyy", meaning: "water", confidence: "high" };
  }
  if (normalized === normalizeArabic("جميل")) {
    dialectData.egyptian = { spelling: "حلو", pronunciation: "hilw", meaning: "beautiful, nice", confidence: "high" };
    dialectData.levantine = { spelling: "حلو", pronunciation: "hilu", meaning: "beautiful, nice", confidence: "high" };
  }
  if (normalized === normalizeArabic("اين")) {
    dialectData.msa = { spelling: "أين", pronunciation: "ayna", meaning: "where", confidence: "high" };
    dialectData.egyptian = { spelling: "فين", pronunciation: "feen", meaning: "where", confidence: "high" };
    dialectData.levantine = { spelling: "وين", pronunciation: "weyn", meaning: "where", confidence: "high" };
  }
  if (normalized === normalizeArabic("ماذا")) {
    dialectData.msa = { spelling: "ماذا", pronunciation: "maadha", meaning: "what", confidence: "high" };
    dialectData.egyptian = { spelling: "ايه", pronunciation: "eih", meaning: "what", confidence: "high" };
    dialectData.levantine = { spelling: "شو", pronunciation: "shu", meaning: "what", confidence: "high" };
  }
  if (normalized === normalizeArabic("اريد")) {
    dialectData.msa = { spelling: "أريد", pronunciation: "ureed", meaning: "I want", confidence: "high" };
    dialectData.egyptian = { spelling: "عايز", pronunciation: "'aayiz", meaning: "I want", confidence: "high" };
    dialectData.levantine = { spelling: "بدي", pronunciation: "biddi", meaning: "I want", confidence: "high" };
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
  const entry = lookupWord(surfaceForm);
  const romanization = entry?.romanization || romanize(surfaceForm);
  const primaryMeaning = entry?.meaning || `Arabic word: ${romanization}`;
  const detectedDialects = detectDialects(surfaceForm, context);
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
  const entry = lookupWord(surfaceForm);

  let usageNotes: string | null = null;
  const detectedDialects = detectDialects(surfaceForm, context);
  
  if (entry) {
    if (entry.dialects.includes("quran")) {
      usageNotes = "This word appears in Classical Arabic and Quranic texts. It carries formal, literary connotations.";
    } else if (entry.dialects.includes("egyptian") && !entry.dialects.includes("msa")) {
      usageNotes = "This is a colloquial Egyptian expression. Common in everyday speech across Egypt.";
    } else if (entry.dialects.includes("levantine") && !entry.dialects.includes("msa")) {
      usageNotes = "This is a Levantine dialect word used across Syria, Lebanon, Jordan, and Palestine.";
    } else {
      usageNotes = "This is a Modern Standard Arabic word used in formal writing and media across the Arab world.";
    }
  } else {
    usageNotes = "This word was not found in our dictionary. The romanization and dialect detection are approximate.";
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
