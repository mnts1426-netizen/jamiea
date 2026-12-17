/* Picks the best-sounding voice the device has. Neural voices (Edge's "Online (Natural)", Google's,
   Apple's Premium/Enhanced) sound far more human than the basic ones, and they cost nothing. */

const GOOD = [/natural/i, /neural/i, /online/i, /premium/i, /enhanced/i, /google/i, /siri/i, /hamed|zariyah|shakir|salma|hoda|naayf|maged|laila|majed|tarik/i];

function score(v: SpeechSynthesisVoice, lang: string): number {
  let s = 0;
  const l = v.lang.toLowerCase();
  if (lang === "ar") s += l === "ar-sa" ? 30 : l.startsWith("ar-") ? 20 : 15;
  else s += l === "en-us" || l === "en-gb" ? 20 : 15;
  GOOD.forEach((re, i) => {
    if (re.test(v.name)) s += 20 - i;
  });
  if (!v.localService) s += 3; // the cloud voices are the newer, natural ones
  return s;
}

/** The device's voices for a language, best first. */
export function voicesFor(locale: string): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  const lang = locale === "ar" ? "ar" : "en";
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith(lang))
    .sort((a, b) => score(b, lang) - score(a, lang));
}

/** The student's chosen voice (by name) if the device still has it, otherwise the best one. */
export function preferredVoice(locale: string): SpeechSynthesisVoice | undefined {
  const list = voicesFor(locale);
  const want = localStorage.getItem(`voice-${locale}`);
  return list.find((v) => v.name === want) ?? list[0];
}

/** Text as it should be spoken: no Markdown marks, links read as their words, simple maths read out. */
export function speakable(text: string, locale: string): string {
  const ar = locale === "ar";
  return text
    .replace(/\$\$?([^$]+)\$\$?/g, (_m, tex: string) =>
      tex
        .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, ar ? "$1 على $2" : "$1 over $2")
        .replace(/\^\{?2\}?/g, ar ? " تربيع" : " squared")
        .replace(/\^\{?([^}\s]+)\}?/g, ar ? " أس $1" : " to the power $1")
        .replace(/\\sqrt\{([^}]*)\}/g, ar ? "جذر $1" : "root of $1")
        .replace(/\\(times|cdot)/g, ar ? " ضرب " : " times ")
        .replace(/=/g, ar ? " يساوي " : " equals ")
        .replace(/\\[a-zA-Z]+/g, " ")
        .replace(/[{}_]/g, " "),
    )
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/^\s*\|?[-:| ]+\|?\s*$/gm, " ")
    .replace(/[#*_`>|~]/g, " ")
    .replace(/[ \t]+/g, " ");
}

export const RATES = [0.8, 1, 1.2, 1.5];
export const savedRate = () => {
  const r = Number(typeof window !== "undefined" ? localStorage.getItem("ttsRate") : 1);
  return RATES.includes(r) ? r : 1;
};
