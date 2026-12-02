const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function isConfiguredSecret(val?: string | null): boolean {
  if (!val) return false
  const clean = val.trim().replace(/^["']|["']$/g, '')
  if (!clean) return false
  const lower = clean.toLowerCase()
  if (
    lower.includes('xxxxxxxxx') ||
    lower.includes('your-') ||
    lower.includes('dummy') ||
    lower.includes('domainanda')
  ) {
    return false
  }
  return true
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] || ch);
}

export function stripHeaderControlChars(value: unknown): string {
  return String(value ?? "")
    .replace(/[\r\n\u0000-\u001f\u007f]+/g, " ")
    .trim();
}

const rateLimitStore = new Map<string, number[]>();

export function consumeRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  now = Date.now()
): { allowed: boolean; retryAfterSeconds: number } {
  if (rateLimitStore.size > 2000) {
    for (const [k, stamps] of rateLimitStore.entries()) {
      const fresh = stamps.filter((t) => now - t < windowMs);
      if (fresh.length === 0) rateLimitStore.delete(k);
      else rateLimitStore.set(k, fresh);
    }
  }

  const prev = rateLimitStore.get(key) || [];
  const active = prev.filter((t) => now - t < windowMs);

  if (active.length >= maxRequests) {
    const oldest = active[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateLimitStore.set(key, active);
    return { allowed: false, retryAfterSeconds };
  }

  active.push(now);
  rateLimitStore.set(key, active);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function getClientIpFromHeaders(headerStore: Headers): string {
  const xff = headerStore.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return headerStore.get("x-real-ip")?.trim() || "unknown";
}

export function validateStrongPassword(password: string): { ok: true } | { ok: false; error: string } {
  if (!password || password.length < 8) {
    return { ok: false, error: "Password minimal 8 karakter." };
  }
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumberOrSymbol = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password);
  if (!hasLetter || !hasNumberOrSymbol) {
    return {
      ok: false,
      error: "Password wajib mengandung kombinasi huruf dan angka atau simbol.",
    };
  }
  return { ok: true };
}

export type AllowedUploadKind = "jpg" | "png" | "webp";
export const MAX_UPLOAD_FILE_BYTES = 3 * 1024 * 1024;

const UPLOAD_MIME_BY_KIND: Record<AllowedUploadKind, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

function detectKindByMagicBytes(buffer: Buffer): AllowedUploadKind | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "png";
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export function decodeAndValidateBase64Upload(
  dataUrl: string,
  allowedKinds: ReadonlyArray<AllowedUploadKind> = ["png", "jpg", "webp"]
):
  | { ok: true; buffer: Buffer; ext: AllowedUploadKind; contentType: string }
  | { ok: false; error: string } {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl.trim());
  if (!match) {
    return { ok: false, error: "Format file upload tidak valid." };
  }
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_FILE_BYTES) {
    return { ok: false, error: "Ukuran gambar maksimal 3 MB." };
  }
  const kind = detectKindByMagicBytes(buffer);
  if (!kind || !allowedKinds.includes(kind)) {
    return { ok: false, error: "Format file harus berupa PNG, JPG, atau WebP yang valid." };
  }
  return { ok: true, buffer, ext: kind, contentType: UPLOAD_MIME_BY_KIND[kind] };
}
