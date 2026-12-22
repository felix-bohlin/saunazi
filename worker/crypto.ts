const PBKDF2_ITERATIONS = 100_000
const encoder = new TextEncoder()

const hex = (buffer: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")

const fromHex = (value: string) =>
  new Uint8Array(
    value.match(/../g)?.map((byte) => Number.parseInt(byte, 16)) ?? [],
  )

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "")

export const randomToken = (size = 32) =>
  base64url(crypto.getRandomValues(new Uint8Array(size)))

export const randomSeed = () =>
  crypto.getRandomValues(new Uint32Array(1))[0] ?? 1

export const sha256 = async (value: string) =>
  hex(await crypto.subtle.digest("SHA-256", encoder.encode(value)))

const pepperKey = (pepper: string) =>
  crypto.subtle.importKey(
    "raw",
    encoder.encode(pepper),
    { hash: "SHA-256", name: "HMAC" },
    false,
    ["sign"],
  )

const derive = async (pin: string, salt: Uint8Array, pepper: string) => {
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"],
  )
  const bits = await crypto.subtle.deriveBits(
    { hash: "SHA-256", iterations: PBKDF2_ITERATIONS, name: "PBKDF2", salt },
    material,
    256,
  )
  return new Uint8Array(
    await crypto.subtle.sign("HMAC", await pepperKey(pepper), bits),
  )
}

export const hashPin = async (pin: string, pepper: string) => {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return { hash: hex(await derive(pin, salt, pepper)), salt: hex(salt) }
}

export const verifyPin = async (
  pin: string,
  pepper: string,
  stored: { hash: string; salt: string },
) => {
  const actual = await derive(pin, fromHex(stored.salt), pepper)
  const expected = fromHex(stored.hash)
  return (
    actual.byteLength === expected.byteLength &&
    crypto.subtle.timingSafeEqual(actual, expected)
  )
}
