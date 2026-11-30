import * as Notifications from "expo-notifications";
import { RRule } from "rrule";

export type ReminderFrequency = "once" | "daily" | "weekly" | "monthly";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export function buildRRuleString(
  frequency: Exclude<ReminderFrequency, "once">,
  dtstart: Date = new Date()
): string {
  const freqMap = {
    daily: RRule.DAILY,
    weekly: RRule.WEEKLY,
    monthly: RRule.MONTHLY,
  } as const;

  const rule = new RRule({
    freq: freqMap[frequency],
    interval: 1,
    dtstart,
  });

  return rule.toString();
}

export function computeNextOccurrence(
  rruleString: string,
  after: Date = new Date()
): Date | null {
  try {
    const rule = RRule.fromString(rruleString);
    return rule.after(after, false);
  } catch {
    return null;
  }
}

export async function ensureNotificationPermissions(): Promise<boolean> {
  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted) {
    return true;
  }

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function scheduleReminderNotification(
  title: string,
  triggerDate: Date,
  workspaceId: string
): Promise<string | null> {
  const granted = await ensureNotificationPermissions();
  if (!granted) {
    return null;
  }

  const secondsUntil = Math.max(
    1,
    Math.round((triggerDate.getTime() - Date.now()) / 1000)
  );

  return Notifications.scheduleNotificationAsync({
    content: {
      title: "LifeOS Reminder",
      body: title,
      data: { workspaceId },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: secondsUntil,
      repeats: false,
    },
  });
}
