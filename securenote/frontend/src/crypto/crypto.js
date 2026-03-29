const IV_LENGTH = 12;
const PBKDF2_ITERATIONS = 100000;
const KEY_LENGTH_BITS = 256;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Derive a non-extractable AES-256 key using PBKDF2.
 * The key material never leaves the browser and cannot be exported.
 */
export async function deriveKey(password, salt) {
  if (typeof password !== "string" || password.length === 0) {
    throw new Error("password must be a non-empty string");
  }

  const saltBytes =
    typeof salt === "string" ? encoder.encode(salt) : new Uint8Array(salt);

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    {
      name: "AES-GCM",
      length: KEY_LENGTH_BITS,
    },
    false,
    ["encrypt", "decrypt"]
  );
}

/**
 * Encrypt plaintext with AES-256-GCM and return base64(IV + ciphertext).
 */
export async function encrypt(text, key) {
  if (typeof text !== "string") {
    throw new Error("text must be a string");
  }

  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const plaintextBytes = encoder.encode(text);

  const ciphertextBuffer = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
    },
    key,
    plaintextBytes
  );

  const ciphertextBytes = new Uint8Array(ciphertextBuffer);
  const payload = new Uint8Array(iv.length + ciphertextBytes.length);
  payload.set(iv, 0);
  payload.set(ciphertextBytes, iv.length);

  return bufferToBase64(payload.buffer);
}

/**
 * Decrypt base64(IV + ciphertext) with AES-256-GCM and return plaintext.
 */
export async function decrypt(ciphertext, key) {
  if (typeof ciphertext !== "string" || ciphertext.length === 0) {
    throw new Error("ciphertext must be a non-empty base64 string");
  }

  const payload = base64ToUint8Array(ciphertext);
  if (payload.length <= IV_LENGTH) {
    throw new Error("ciphertext payload is too short");
  }

  const iv = payload.slice(0, IV_LENGTH);
  const encryptedData = payload.slice(IV_LENGTH);

  const plaintextBuffer = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv,
    },
    key,
    encryptedData
  );

  return decoder.decode(plaintextBuffer);
}
