export type SubscriptionTier = "free" | "pro" | "duo";

export interface Entitlements {
  pro: boolean;
  duo: boolean;
  tier: SubscriptionTier;
}

export interface BiometricCapability {
  isAvailable: boolean;
  isEnrolled: boolean;
  label: string;
}

export interface SessionCredentials {
  userId: string;
  email: string;
  passcodeHash: string;
}
