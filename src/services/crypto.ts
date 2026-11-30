import QuickCrypto from "react-native-quick-crypto";
import { readSecret, saveSecret } from "@/services/keychain";

const WORKSPACE_KEY_PREFIX = "workspace_e2ee_key_";
const PAYLOAD_VERSION = "v1";

function getBuffer() {
  return QuickCrypto.Buffer;
}

export function generateMasterKeyHex(): string {
  const bytes = QuickCrypto.randomBytes(32);
  return getBuffer().from(bytes).toString("hex");
}

export function deriveKeyFromPassphrase(
  passphrase: string,
  saltHex: string
): string {
  const BufferImpl = getBuffer();
  const derived = QuickCrypto.pbkdf2Sync(
    passphrase,
    BufferImpl.from(saltHex, "hex"),
    100_000,
    32,
    "sha256"
  );
  return BufferImpl.from(derived).toString("hex");
}

export async function getOrCreateWorkspaceKey(
  workspaceId: string
): Promise<string> {
  const storageKey = `${WORKSPACE_KEY_PREFIX}${workspaceId}`;
  const existing = await readSecret(storageKey);
  if (existing && existing.length === 64) {
    return existing;
  }

  const freshKey = generateMasterKeyHex();
  const saved = await saveSecret(storageKey, freshKey);
  if (!saved) {
    throw new Error("Failed to persist workspace encryption key in Keychain");
  }
  return freshKey;
}

export function encryptText(plaintext: string, keyHex: string): string {
  const BufferImpl = getBuffer();
  const key = BufferImpl.from(keyHex, "hex");
  const iv = QuickCrypto.randomBytes(12);
  const cipher = QuickCrypto.createCipheriv("aes-256-gcm", key, iv);

  const encrypted = BufferImpl.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [
    PAYLOAD_VERSION,
    BufferImpl.from(iv).toString("hex"),
    BufferImpl.from(authTag).toString("hex"),
    encrypted.toString("base64"),
  ].join(":");
}

export function decryptText(payload: string, keyHex: string): string {
  const parts = payload.split(":");
  if (parts.length !== 4 || parts[0] !== PAYLOAD_VERSION) {
    throw new Error("Unsupported encrypted payload format");
  }

  const [, ivHex, tagHex, cipherBase64] = parts;
  if (!ivHex || !tagHex || cipherBase64 === undefined) {
    throw new Error("Malformed encrypted payload");
  }

  const BufferImpl = getBuffer();
  const key = BufferImpl.from(keyHex, "hex");
  const iv = BufferImpl.from(ivHex, "hex");
  const authTag = BufferImpl.from(tagHex, "hex");
  const ciphertext = BufferImpl.from(cipherBase64, "base64");

  const decipher = QuickCrypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = BufferImpl.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}
