import "server-only";
import { lookup as dnsLookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { HttpError } from "./firebase-admin";

/* Reads a public web page for a student's sources. The server fetches an address the student typed,
   so it must never reach this machine or a private network: every connection (redirects included)
   checks the address it actually connects to, which also stops a name that changes its answer. */

const MAX_BYTES = 3 * 1024 * 1024;
const TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;

function privateAddress(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254)
      || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19));
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:")) return privateAddress(v6.slice(7));
  return v6 === "::" || v6 === "::1" || v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe8") || v6.startsWith("fe9")
    || v6.startsWith("fea") || v6.startsWith("feb") || v6.startsWith("ff") || v6.startsWith("64:ff9b") || v6.startsWith("2001:db8");
}

type LookupCb = (err: NodeJS.ErrnoException | null, address: string | { address: string; family: number }[], family?: number) => void;
function safeLookup(host: string, opts: { all?: boolean }, cb: LookupCb) {
  dnsLookup(host, { all: true }, (err, list) => {
    if (err) return cb(err, "");
    const bad = list.find((a) => privateAddress(a.address));
    if (bad || !list.length) return cb(Object.assign(new Error("blocked address"), { code: "EBLOCKED" }), "");
    if (opts.all) cb(null, list);
    else cb(null, list[0].address, list[0].family);
  });
}

export function checkUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new HttpError(400, "bad url");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new HttpError(400, "bad url");
  if (url.username || url.password || (url.port && url.port !== "80" && url.port !== "443")) throw new HttpError(400, "bad url");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host) && privateAddress(host)) throw new HttpError(400, "bad url");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal") || host.endsWith(".local")) throw new HttpError(400, "bad url");
  return url;
}

function getOnce(url: URL): Promise<{ status: number; location?: string; type: string; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const mod = url.protocol === "https:" ? https : http;
    const req = mod.get(
      url,
      {
        lookup: safeLookup as unknown as typeof dnsLookup,
        timeout: TIMEOUT_MS,
        headers: { "User-Agent": "Mozilla/5.0 (compatible; StudyPlatformReader/1.0)", Accept: "text/html,text/plain;q=0.9,*/*;q=0.1", "Accept-Language": "ar,en;q=0.8" },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          res.resume();
          return resolve({ status, location: res.headers.location, type: "", body: Buffer.alloc(0) });
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > MAX_BYTES) {
            req.destroy();
            return resolve({ status, type: String(res.headers["content-type"] ?? ""), body: Buffer.concat(chunks) });
          }
          chunks.push(c);
        });
        res.on("end", () => resolve({ status, type: String(res.headers["content-type"] ?? ""), body: Buffer.concat(chunks) }));
        res.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
  });
}

/** The page's title and readable text. */
export async function fetchPage(raw: string): Promise<{ url: string; title: string; text: string }> {
  let url = checkUrl(raw);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let res;
    try {
      res = await getOnce(url);
    } catch (e) {
      throw new HttpError(422, (e as { code?: string }).code === "EBLOCKED" ? "bad url" : "page unreachable");
    }
    if (res.location) {
      url = checkUrl(new URL(res.location, url).toString());
      continue;
    }
    if (res.status >= 400) throw new HttpError(422, "page unreachable");
    const type = res.type.toLowerCase();
    if (!type.includes("text/html") && !type.includes("text/plain") && !type.includes("xhtml")) throw new HttpError(415, "not a web page");
    const charset = /charset=([\w-]+)/.exec(type)?.[1] ?? "utf-8";
    let body: string;
    try {
      body = new TextDecoder(charset).decode(res.body);
    } catch {
      body = new TextDecoder("utf-8").decode(res.body);
    }
    const page = type.includes("text/plain") ? { title: url.hostname, text: body } : htmlToText(body);
    const text = page.text.slice(0, 200_000);
    if (text.replace(/\s/g, "").length < 200) throw new HttpError(422, "no readable text");
    return { url: url.toString(), title: page.title || url.hostname, text };
  }
  throw new HttpError(422, "page unreachable");
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", laquo: "«", raquo: "»", hellip: "…", mdash: "—", ndash: "–" };
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "";
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });

export function htmlToText(html: string): { title: string; text: string } {
  const title = decode(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
  // The article itself when the page marks it, otherwise the body.
  const main = /<article[\s\S]*?<\/article>/i.exec(html)?.[0] ?? /<main[\s\S]*?<\/main>/i.exec(html)?.[0] ?? html;
  const text = decode(
    main
      .replace(/<(script|style|noscript|svg|nav|footer|header|aside|form|iframe|template)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(br|hr)\s*\/?>/gi, "\n")
      .replace(/<li\b[^>]*>/gi, "\n• ")
      .replace(/<\/(p|div|section|article|h[1-6]|li|tr|blockquote|pre|table|ul|ol)>/gi, "\n")
      .replace(/<h([1-6])\b[^>]*>/gi, (_m, n: string) => `\n${"#".repeat(Number(n))} `)
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\f\v\u00a0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { title, text };
}

/** A YouTube address in its plain form, or null if it isn't one. */
export function youtubeUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\./, "");
  let id = "";
  if (host === "youtu.be") id = url.pathname.slice(1);
  else if (host === "youtube.com" || host === "music.youtube.com") {
    id = url.searchParams.get("v") ?? "";
    const m = /^\/(shorts|live|embed)\/([\w-]{11})/.exec(url.pathname);
    if (m) id = m[2];
  } else return null;
  return /^[\w-]{11}$/.test(id) ? `https://www.youtube.com/watch?v=${id}` : null;
}
