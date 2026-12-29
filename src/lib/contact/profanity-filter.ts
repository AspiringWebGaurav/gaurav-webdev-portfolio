/**
 * High-Precision Multi-Lingual Profanity & Abuse Filter (English, Hindi, Marathi, Devanagari)
 * Ported from gaurav-webdev-portfolio with zero external dependencies.
 */

const ENGLISH_PROFANITY = [
  "fuck",
  "fucker",
  "fucking",
  "fucked",
  "fuckoff",
  "fuckyou",
  "motherfucker",
  "shit",
  "bullshit",
  "bitch",
  "bitches",
  "bitching",
  "asshole",
  "arsehole",
  "dickhead",
  "cunt",
  "cunts",
  "bastard",
  "pussy",
  "slut",
  "whore",
  "cocksucker",
  "twat",
  "wanker",
  "prick",
  "nigger",
  "nigga",
  "faggot",
  "retard",
  "jackass",
  "douchebag",
  "stfu",
];

const HINDI_PROFANITY = [
  "chutiya",
  "chutiye",
  "chootiya",
  "chutiyapa",
  "chutya",
  "madarchod",
  "madarchot",
  "madarjaat",
  "maderchod",
  "bhenchod",
  "behenchod",
  "benchod",
  "bhosdike",
  "bhosadike",
  "bhosdiwala",
  "bhosada",
  "bhosda",
  "gaand",
  "gandu",
  "gaandu",
  "gandfaad",
  "lauda",
  "lawda",
  "loda",
  "lodha",
  "harami",
  "kamina",
  "kaminey",
  "kuttiya",
  "randi",
  "raand",
  "rande",
  "jhant",
  "jhaant",
  "chudai",
  "chudwa",
  "tatte",
  "tatton",
  "bhadwe",
  "bhadwa",
  "bhadve",
  "lodu",
  "suar",
];

const MARATHI_PROFANITY = [
  "lavdya",
  "laudya",
  "lavde",
  "laude",
  "zavlya",
  "zhavlya",
  "zhavadya",
  "zhavadye",
  "zhavla",
  "zhavali",
  "bhadva",
  "bhadvya",
  "gandit",
  "gandmarli",
  "gandfatli",
  "aaizhavli",
  "aaighalya",
  "aaichigand",
  "bapachya",
  "bokachya",
  "mulyachya",
  "shembya",
  "raandya",
  "randya",
  "chavtola",
  "kutryachya",
];

const DEVANAGARI_PROFANITY = [
  "मादरचोद",
  "मादरचोत",
  "भेनचोद",
  "बहनचोद",
  "भोसडीके",
  "भोसडीवाला",
  "भोसडा",
  "चुतिया",
  "चुतिये",
  "चूत",
  "गांडू",
  "लवडे",
  "लवड्या",
  "लौडा",
  "लौडे",
  "हरामी",
  "कमीना",
  "कमीने",
  "रांड",
  "रांडी",
  "झावल्या",
  "झावड्या",
  "झावला",
  "आईची गांड",
  "आई झावली",
  "भडवा",
  "भडव्या",
  "भडवे",
  "झांट",
  "तट्टे",
  "हिजडा",
  "छक्का",
  "कुत्रीच्या",
];

const PROHIBITED_PHRASES = [
  "fuck you",
  "fuck off",
  "go die",
  "mother fucker",
  "aai zhavli",
  "aai chi gand",
  "gandit ghal",
  "aai ghalya",
  "teri maa ki",
  "maa ki chut",
  "kutryachya aai",
];

const OBFUSCATED_PATTERNS = [
  /\bf+[u*!@_.\-\s0]+c+k+(?:e+r+|i+n+g+|e+d+|o+f+f+|y+o+u+)?\b/i,
  /\bb+[!i*1@_.\-\s]+t+c+h+(?:e+s+|i+n+g+)?\b/i,
  /\ba+s+s+h+[o*0_.\-\s]+l+e+s?\b/i,
  /\bc+u+n+t+s?\b/i,
  /\bm+[@a*4_.\-\s]+d+[@a*4_.\-\s]+r+c+h+[o*0_.\-\s]+[td]+\b/i,
  /\bb+h+[e*3*i_.\-\s]+n+c+h+[o*0_.\-\s]+[td]+\b/i,
  /\bb+h+[o*0_.\-\s]+s+[a*d*i*k*e*1!_.\-\s]{3,}\b/i,
  /\bc+h+[u*!o0_.\-\s]+t+[i*!1_.\-\s]+y+[@a_.\-\s]*\b/i,
  /\bl+[@a*4_.\-\s]+[v*w_.\-\s]+d+[y*e*a_.\-\s]+\b/i,
  /\bz+h*[@a*4_.\-\s]+v+l+[y*a*e_.\-\s]+\b/i,
];

const PROHIBITED_SET = new Set([
  ...ENGLISH_PROFANITY,
  ...HINDI_PROFANITY,
  ...MARATHI_PROFANITY,
  ...DEVANAGARI_PROFANITY,
]);

const HOMOGLYPHS: Record<string, string> = {
  "а": "a",
  "е": "e",
  "о": "o",
  "р": "p",
  "с": "c",
  "у": "y",
  "х": "x",
  "і": "i",
  "ј": "j",
  "ѕ": "s",
};

export function normalizeTextSafe(text: string): string {
  let cleaned = text;
  for (const [homo, latin] of Object.entries(HOMOGLYPHS)) {
    cleaned = cleaned.split(homo).join(latin);
  }
  return cleaned.replace(/[\u200B-\u200D\uFEFF]/g, "").toLowerCase();
}

export interface ProfanityCheckResult {
  hasProfanity: boolean;
  matchedTerm?: string;
  error?: string;
}

export function checkProfanity(text: string): ProfanityCheckResult {
  if (!text || typeof text !== "string") {
    return { hasProfanity: false };
  }

  const rawLower = text.toLowerCase();
  const normalized = normalizeTextSafe(text);

  for (const phrase of PROHIBITED_PHRASES) {
    if (rawLower.includes(phrase) || normalized.includes(phrase)) {
      return {
        hasProfanity: true,
        matchedTerm: phrase,
        error: "Message contains prohibited phrases. Please maintain a professional tone.",
      };
    }
  }

  const rawWords = rawLower.split(/[\s,./!?;:()\[\]{}"'+=_*-]+/).filter(Boolean);
  const normalizedWords = normalized.split(/[\s,./!?;:()\[\]{}"'+=_*-]+/).filter(Boolean);

  for (const word of rawWords) {
    if (PROHIBITED_SET.has(word)) {
      return {
        hasProfanity: true,
        matchedTerm: word,
        error: "Message contains prohibited or abusive language. Please maintain a professional tone.",
      };
    }
  }

  for (const word of normalizedWords) {
    if (PROHIBITED_SET.has(word)) {
      return {
        hasProfanity: true,
        matchedTerm: word,
        error: "Message contains prohibited or abusive language. Please maintain a professional tone.",
      };
    }
  }

  for (const pattern of OBFUSCATED_PATTERNS) {
    if (pattern.test(rawLower) || pattern.test(normalized)) {
      return {
        hasProfanity: true,
        error: "Message contains prohibited or abusive language. Please maintain a professional tone.",
      };
    }
  }

  return { hasProfanity: false };
}
