import { TimerMode } from "./active-timer";
import { PomodoroSettings } from "./types";
import { validPomodoroSettings } from "./pomodoro";

export interface TimerPreferences {
  mode: TimerMode;
  minutes: number;
  sound: boolean;
  pomodoro: PomodoroSettings;
}
export const defaultTimerPreferences: TimerPreferences = {
  mode: "stopwatch", minutes: 25, sound: true,
  pomodoro: { focusSeconds: 1500, breakSeconds: 300, totalSessions: 4 },
};
export function timerPreferenceScope(projectId?: string, taskId?: string) {
  return projectId ? `project:${projectId}` : taskId ? `task:${taskId}` : "general";
}
export function parseTimerPreferences(raw: string | null): Record<string, TimerPreferences> {
  try {
    const stored: unknown = JSON.parse(raw || "{}");
    if (!stored || typeof stored !== "object" || Array.isArray(stored)) return {};
    return Object.fromEntries(Object.entries(stored).map(([key, value]) => {
      const p = value && typeof value === "object" ? value : {};
      return [key, {
        mode: p.mode === "pomodoro" || p.mode === "countdown" ? p.mode : "stopwatch",
        minutes: Number.isInteger(p.minutes) && p.minutes >= 1 && p.minutes <= 1440 ? p.minutes : 25,
        sound: p.sound !== false,
        pomodoro: p.pomodoro && validPomodoroSettings(p.pomodoro) ? p.pomodoro : defaultTimerPreferences.pomodoro,
      }];
    }));
  } catch { return {}; }
}
