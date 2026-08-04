/** Official / widely used Indian locale options for Syncpedia UI. */
export type LocaleCode =
  | "en"
  | "hi"
  | "bn"
  | "te"
  | "mr"
  | "ta"
  | "gu"
  | "kn"
  | "ml"
  | "pa"
  | "or"
  | "as"
  | "ur"
  | "ne"
  | "sa"
  | "sd"
  | "kok"
  | "mai"
  | "doi"
  | "mni"
  | "sat"
  | "ks"
  | "brx";

export type LocaleOption = {
  code: LocaleCode;
  label: string;
  native: string;
  /** BCP 47 tag for <html lang> */
  bcp47: string;
  dir?: "ltr" | "rtl";
};

export const LOCALES: LocaleOption[] = [
  { code: "en", label: "English (India)", native: "English", bcp47: "en-IN" },
  { code: "hi", label: "Hindi", native: "हिन्दी", bcp47: "hi-IN" },
  { code: "bn", label: "Bengali", native: "বাংলা", bcp47: "bn-IN" },
  { code: "te", label: "Telugu", native: "తెలుగు", bcp47: "te-IN" },
  { code: "mr", label: "Marathi", native: "मराठी", bcp47: "mr-IN" },
  { code: "ta", label: "Tamil", native: "தமிழ்", bcp47: "ta-IN" },
  { code: "gu", label: "Gujarati", native: "ગુજરાતી", bcp47: "gu-IN" },
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ", bcp47: "kn-IN" },
  { code: "ml", label: "Malayalam", native: "മലയാളം", bcp47: "ml-IN" },
  { code: "pa", label: "Punjabi", native: "ਪੰਜਾਬੀ", bcp47: "pa-IN" },
  { code: "or", label: "Odia", native: "ଓଡ଼ିଆ", bcp47: "or-IN" },
  { code: "as", label: "Assamese", native: "অসমীয়া", bcp47: "as-IN" },
  { code: "ur", label: "Urdu", native: "اردو", bcp47: "ur-IN", dir: "rtl" },
  { code: "ne", label: "Nepali", native: "नेपाली", bcp47: "ne-IN" },
  { code: "sa", label: "Sanskrit", native: "संस्कृतम्", bcp47: "sa-IN" },
  { code: "sd", label: "Sindhi", native: "سنڌي", bcp47: "sd-IN", dir: "rtl" },
  { code: "kok", label: "Konkani", native: "कोंकणी", bcp47: "kok-IN" },
  { code: "mai", label: "Maithili", native: "मैथिली", bcp47: "mai-IN" },
  { code: "doi", label: "Dogri", native: "डोगरी", bcp47: "doi-IN" },
  { code: "mni", label: "Manipuri", native: "মৈতৈলোন্", bcp47: "mni-IN" },
  { code: "sat", label: "Santali", native: "ᱥᱟᱱᱛᱟᱲᱤ", bcp47: "sat-IN" },
  { code: "ks", label: "Kashmiri", native: "کٲشُر", bcp47: "ks-IN", dir: "rtl" },
  { code: "brx", label: "Bodo", native: "बड़ो", bcp47: "brx-IN" },
];

export const LANGUAGE_KEY = "syncpedia_language";

export function isLocaleCode(v: string): v is LocaleCode {
  return LOCALES.some((l) => l.code === v);
}

export function localeMeta(code: LocaleCode): LocaleOption {
  return LOCALES.find((l) => l.code === code) ?? LOCALES[0]!;
}
