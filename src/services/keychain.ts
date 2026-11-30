import * as Keychain from "react-native-keychain";

const KEYCHAIN_SERVICE = "com.lifeos.app.vault";

export async function saveSecret(key: string, value: string): Promise<boolean> {
  try {
    const result = await Keychain.setGenericPassword(key, value, {
      service: `${KEYCHAIN_SERVICE}.${key}`,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    return Boolean(result);
  } catch {
    return false;
  }
}

export async function readSecret(key: string): Promise<string | null> {
  try {
    const credentials = await Keychain.getGenericPassword({
      service: `${KEYCHAIN_SERVICE}.${key}`,
    });
    if (!credentials) {
      return null;
    }
    return credentials.password;
  } catch {
    return null;
  }
}

export async function deleteSecret(key: string): Promise<boolean> {
  try {
    return await Keychain.resetGenericPassword({
      service: `${KEYCHAIN_SERVICE}.${key}`,
    });
  } catch {
    return false;
  }
}
