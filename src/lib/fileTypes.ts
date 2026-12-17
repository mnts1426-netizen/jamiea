/** The files a student can upload, shared by the upload button (what the picker shows) and the server (what it accepts). */
export const MAX_UPLOAD = 20 * 1024 * 1024;
/** Lecture recordings may be larger: up to the storage bucket's own limit. */
export const MAX_AUDIO = 50 * 1024 * 1024;

export const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation";

/** By extension, because some systems (Windows for Office files, iPhone for HEIC) send no type or a generic one. */
const BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
  docx: DOCX,
  pptx: PPTX,
  txt: "text/plain",
  md: "text/markdown",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  wav: "audio/wav",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  webm: "audio/webm",
};

export const isAudio = (contentType: string) => contentType.startsWith("audio/");
/** The largest file of this type a student may upload. */
export const maxSize = (contentType: string) => (isAudio(contentType) ? MAX_AUDIO : MAX_UPLOAD);

export const UPLOAD_TYPES = [...new Set(Object.values(BY_EXT))] as [string, ...string[]];

/** For the file picker: extensions as well as types, so Windows and iPhone show the files. */
export const ACCEPT = [...Object.keys(BY_EXT).map((e) => `.${e}`), ...UPLOAD_TYPES].join(",");

/** The file's type as the site knows it, or null when it is not one we accept. */
export function uploadType(name: string, browserType: string): string | null {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const byExt = BY_EXT[ext];
  if (UPLOAD_TYPES.includes(browserType)) return browserType;
  return byExt ?? null;
}

/** A short label for a file's type, shown on its card. */
export function typeLabel(contentType: string): string {
  if (contentType === "application/pdf") return "PDF";
  if (contentType === DOCX) return "Word";
  if (contentType === PPTX) return "PPT";
  if (contentType.startsWith("text/")) return "TXT";
  if (isAudio(contentType)) return "AUDIO";
  return "IMG";
}
