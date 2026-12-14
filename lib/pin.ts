/**
 * PIN hashing for the prototype.
 *
 * The PIN never touches storage in plain text: we keep a PBKDF2-SHA256 hash
 * with a random per-user salt (Web Crypto, runs in the browser).
 *
 * Still demo-grade: a 4-digit PIN has only 10,000 values, so anyone with the
 * device's localStorage could brute-force it offline. TODO(prod): verify the
 * PIN server-side (or in the device keystore) with attempt limits and lockout.
 */
const ITERATIONS = 150_000;

function toHex(buf: ArrayBuffer | Uint8Array): string {
  return Array.from(buf instanceof Uint8Array ? buf : new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

async function derive(pin: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: ITERATIONS },
    key,
    256,
  );
  return toHex(bits);
}

export async function hashPin(pin: string): Promise<{ pinHash: string; pinSalt: string }> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { pinHash: await derive(pin, salt), pinSalt: toHex(salt) };
}

/** Constant-time compare of two hex strings of equal length. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verifyPin(pin: string, pinHash: string, pinSalt: string): Promise<boolean> {
  return safeEqual(await derive(pin, fromHex(pinSalt)), pinHash);
}
