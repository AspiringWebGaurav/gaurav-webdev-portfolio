/**
 * Contact Form Validation, Role Defaults & Typo Detection (proto)
 * Matches gaurav-webdev-portfolio's non-forced inquiry flow + profanity & entropy guards.
 */

import { checkProfanity } from "./profanity-filter";

export const USER_ROLES = [
  { id: "anonymous", label: "Anonymous / Confidential", short: "Anonymous" },
  { id: "recruiter", label: "Recruiter / Talent", short: "Recruiter" },
  { id: "founder", label: "Founder / CEO", short: "Founder" },
  { id: "lead", label: "Engineering Lead", short: "Eng Lead" },
  { id: "client", label: "Client / Project", short: "Client" },
  { id: "visitor", label: "Visitor", short: "Visitor" },
] as const;

export const DEFAULT_ROLE = "Anonymous / Confidential";

export const MESSAGE_MIN_WORDS = 1;
export const MESSAGE_MAX_WORDS = 100;
export const MESSAGE_MIN_CHARS = 1;
export const MESSAGE_MAX_CHARS = 1000;

const DOMAIN_TYPO_MAP: Record<string, string> = {
  "gmal.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmale.com": "gmail.com",
  "gmaul.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.co": "gmail.com",
  "gemail.com": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmil.com": "hotmail.com",
  "hotmale.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yaboo.com": "yahoo.com",
  "yaho.co": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "outlok.com": "outlook.com",
  "outloo.com": "outlook.com",
  "outllok.com": "outlook.com",
  "outlook.con": "outlook.com",
  "iclud.com": "icloud.com",
  "iclou.com": "icloud.com",
  "icloud.con": "icloud.com",
  "protonmai.com": "protonmail.com",
  "protonmial.com": "protonmail.com",
};

const BLOCKED_DOMAINS = new Set([
  "test.com",
  "testing.com",
  "fake.com",
  "asdf.com",
  "tempmail.com",
  "mailinator.com",
  "10minutemail.com",
  "guerrillamail.com",
  "throwaway.com",
  "example.com",
  "sample.com",
]);

const SPAM_PATTERNS = [
  /\b(buy\s+viagra|casino\s+online|crypto\s+doubler|free\s+robux|nigerian\s+prince|telegram\s+pump|porn\s+video|seo\s+backlinks|whatsapp\s+blast|guaranteed\s+roi)\b/i,
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/i,
  /(?:javascript|data|vbscript):/i,
  /on(?:load|error|click|mouseover)\s*=/i,
];

export interface ValidationResult {
  isValid: boolean;
  error?: string;
  suggestion?: string;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

const KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

/**
 * Detects low-entropy keyboard mash / gibberish tokens such as:
 * "sadassdasdsa", "ADSDASDASDASDASDASDAS", "asdasdasd", "qweqweqwe", "lkjhlkjh".
 */
function isKeyboardMashToken(token: string): boolean {
  const lettersOnly = token.toLowerCase().replace(/[^a-z]/g, "");
  if (lettersOnly.length < 7) return false;

  const uniqueCount = new Set(lettersOnly).size;

  // 1. Repeated 2-4 char n-gram loops inside a word (e.g. "asdasdasd", "sadassdasdsa")
  if (/([a-z]{2,4})\1{2,}/.test(lettersOnly)) return true;

  // 2. Very low character entropy (e.g. only 2-4 distinct letters over 7+ chars)
  if (uniqueCount / lettersOnly.length <= 0.36) return true;

  // 3. Single keyboard-row dominance with tiny alphabet (e.g. "sadassdasdsa")
  for (const row of KEYBOARD_ROWS) {
    let inRow = 0;
    for (const ch of lettersOnly) {
      if (row.includes(ch)) inRow += 1;
    }
    if (inRow / lettersOnly.length >= 0.9 && uniqueCount <= 4) {
      return true;
    }
  }

  return false;
}

function hasKeyboardMash(text: string): boolean {
  const tokens = text.split(/\s+/).filter(Boolean);
  for (const token of tokens) {
    if (isKeyboardMashToken(token)) return true;
  }

  // Whole-input check for spaced mash like "ADSDASDASD ASD ASDASDASD"
  const compact = text.toLowerCase().replace(/[^a-z]/g, "");
  if (compact.length >= 10) {
    const uniqueCount = new Set(compact).size;
    if (uniqueCount <= 4 && uniqueCount / compact.length <= 0.35) {
      return true;
    }
  }

  return false;
}

export function validateName(name: string): ValidationResult {
  const trimmed = name.trim();
  if (!trimmed) {
    return { isValid: false, error: "Please enter your name." };
  }
  if (trimmed.length < 2) {
    return { isValid: false, error: "Name must be at least 2 characters." };
  }
  if (trimmed.length > 60) {
    return { isValid: false, error: "Name must be under 60 characters." };
  }
  if (!/[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF]/.test(trimmed)) {
    return { isValid: false, error: "Name must contain letters." };
  }
  if (hasKeyboardMash(trimmed)) {
    return {
      isValid: false,
      error: "Please enter a real name (avoid keyboard mash or gibberish).",
    };
  }
  const profanityCheck = checkProfanity(trimmed);
  if (profanityCheck.hasProfanity) {
    return {
      isValid: false,
      error: "Name contains disallowed or offensive terms. Please use your real name.",
    };
  }
  return { isValid: true };
}

export function validateEmail(email: string): ValidationResult {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed) {
    return { isValid: false, error: "Please provide an email address." };
  }

  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

  if (!emailRegex.test(trimmed) || trimmed.includes("..")) {
    return {
      isValid: false,
      error: "Please enter a valid email address (e.g. name@domain.com).",
    };
  }

  const parts = trimmed.split("@");
  if (parts.length !== 2) {
    return { isValid: false, error: "Invalid email structure." };
  }

  const domain = parts[1].toLowerCase();
  if (DOMAIN_TYPO_MAP[domain]) {
    const suggestedDomain = DOMAIN_TYPO_MAP[domain];
    return {
      isValid: false,
      error: `Invalid domain @${domain}. Did you mean @${suggestedDomain}?`,
      suggestion: `${parts[0]}@${suggestedDomain}`,
    };
  }

  if (BLOCKED_DOMAINS.has(domain)) {
    return {
      isValid: false,
      error: "Please provide a valid personal or company email address.",
    };
  }

  return { isValid: true };
}

export function validateMessage(message: string): ValidationResult {
  const trimmed = message.trim();
  if (!trimmed || trimmed.length < MESSAGE_MIN_CHARS) {
    return { isValid: false, error: "Please enter your message." };
  }

  if (trimmed.length > MESSAGE_MAX_CHARS) {
    return {
      isValid: false,
      error: `Message must be under ${MESSAGE_MAX_CHARS} characters.`,
    };
  }

  const words = countWords(trimmed);
  if (words > MESSAGE_MAX_WORDS) {
    return {
      isValid: false,
      error: `Message exceeds the ${MESSAGE_MAX_WORDS} words limit (${words}/${MESSAGE_MAX_WORDS} words).`,
    };
  }

  const letterCount = (trimmed.match(/\p{L}/gu) || []).length;
  if (letterCount < 1) {
    return {
      isValid: false,
      error: "Message must contain recognizable words or sentences.",
    };
  }

  if (/(.)\1{4,}/i.test(trimmed)) {
    return {
      isValid: false,
      error: "Message contains repetitive characters. Please use standard wording.",
    };
  }

  if (/\b(\w+)\b(?:\s+\1\b){3,}/i.test(trimmed)) {
    return {
      isValid: false,
      error: "Message contains repetitive words. Please provide a clear inquiry.",
    };
  }

  const longestWord = trimmed
    .split(/\s+/)
    .reduce((max, w) => Math.max(max, w.length), 0);
  if (longestWord > 35) {
    return {
      isValid: false,
      error: "Message contains excessively long unbreakable words or gibberish.",
    };
  }

  if (/(?:asdf|qwer|zxcv|1234|hjkl|poiuy){3,}/i.test(trimmed) || hasKeyboardMash(trimmed)) {
    return {
      isValid: false,
      error: "Message looks like repetitive or gibberish text. Please write a short note.",
    };
  }

  const profanityResult = checkProfanity(trimmed);
  if (profanityResult.hasProfanity) {
    return {
      isValid: false,
      error:
        profanityResult.error ||
        "Message contains abusive or offensive language. Please maintain a professional tone.",
    };
  }

  const urlMatches =
    trimmed.match(/https?:\/\/[^\s]+|www\.[^\s]+|t\.me\/[^\s]+|bit\.ly\/[^\s]+/gi) || [];
  if (urlMatches.length > 2) {
    return {
      isValid: false,
      error: "Please limit URLs to at most 2 references in your initial message.",
    };
  }

  for (const pattern of SPAM_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        isValid: false,
        error: "Message flagged for restricted promotional or script content. Please revise.",
      };
    }
  }

  return { isValid: true };
}
