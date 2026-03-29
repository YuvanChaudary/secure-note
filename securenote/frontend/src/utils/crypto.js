/**
 * Frontend crypto.js - WebCrypto API implementation
 * Handles AES-256-GCM encryption with PBKDF2 key derivation
 * Key never leaves browser - zero-knowledge architecture
 */

/**
 * Derive encryption key from password using PBKDF2
 * Time: O(1) - fixed iterations
 * Space: O(1) - fixed output size
 */
export async function deriveKey(password, salt) {
  const encoder = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits", "deriveKey"]
  );

  const key = await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );

  return key;
}

/**
 * Generate random salt for key derivation
 */
export function generateSalt() {
  return window.crypto.getRandomValues(new Uint8Array(16));
}

/**
 * Encrypt plaintext using AES-256-GCM
 * Input: plaintext (string), key (CryptoKey)
 * Output: { ciphertext, iv, tag } (all as hex strings)
 * 
 * Time: O(n) where n is plaintext length
 * Space: O(n) for ciphertext storage
 */
export async function encrypt(plaintext, key) {
  const encoder = new TextEncoder();
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  const ciphertext = await window.crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: iv,
    },
    key,
    encoder.encode(plaintext)
  );

  return {
    ciphertext: arrayBufferToHex(ciphertext),
    iv: arrayBufferToHex(iv),
  };
}

/**
 * Decrypt AES-256-GCM ciphertext
 * Input: ciphertext (hex), iv (hex), key (CryptoKey)
 * Output: plaintext (string)
 * 
 * Time: O(n) where n is ciphertext length
 * Space: O(n) for plaintext storage
 */
export async function decrypt(ciphertextHex, ivHex, key) {
  const decoder = new TextDecoder();
  const ciphertext = hexToArrayBuffer(ciphertextHex);
  const iv = hexToArrayBuffer(ivHex);

  try {
    const plaintext = await window.crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: iv,
      },
      key,
      ciphertext
    );

    return decoder.decode(plaintext);
  } catch (error) {
    console.error("Decryption failed:", error);
    throw new Error("Failed to decrypt note - key may be incorrect");
  }
}

/**
 * Utility: Convert ArrayBuffer to hex string
 */
function arrayBufferToHex(buffer) {
  const view = new Uint8Array(buffer);
  return Array.from(view)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Utility: Convert hex string to ArrayBuffer
 */
function hexToArrayBuffer(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
  }
  return bytes.buffer;
}

/**
 * Generate a random password (for demo purposes)
 */
export function generatePassword(length = 16) {
  const charset =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
  let password = "";
  const array = new Uint8Array(length);
  window.crypto.getRandomValues(array);
  for (let i = 0; i < length; i++) {
    password += charset[array[i] % charset.length];
  }
  return password;
}

/**
 * Hash a string using SHA-256
 */
export async function hashString(str) {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
  return arrayBufferToHex(hashBuffer);
}
