import { it } from "node:test";
import assert from "node:assert/strict";
import { defaultTimerPreferences, parseTimerPreferences, timerPreferenceScope } from "../src/lib/prototype/timer-preferences";

it("shares a project's selection across tasks while keeping other projects and standalone tasks separate", () => {
  assert.equal(timerPreferenceScope("project-a", "task-a"), timerPreferenceScope("project-a", "task-b"));
  assert.equal(timerPreferenceScope("project-a"), timerPreferenceScope("project-a", "task-a"));
  assert.notEqual(timerPreferenceScope("project-a"), timerPreferenceScope("project-b"));
  assert.notEqual(timerPreferenceScope(undefined, "task-a"), timerPreferenceScope(undefined, "task-b"));
  assert.equal(defaultTimerPreferences.mode, "stopwatch");
});
it("restores project modes and settings without inheriting another project's selection", () => {
  const preferences = parseTimerPreferences(JSON.stringify({
    "project:a": { mode: "countdown", minutes: 45, sound: false },
    "project:b": { mode: "pomodoro", pomodoro: { focusSeconds: 1800, breakSeconds: 600, totalSessions: 3 } },
  }));
  assert.equal(preferences["project:a"].mode, "countdown");
  assert.equal(preferences["project:a"].minutes, 45);
  assert.equal(preferences["project:a"].sound, false);
  assert.deepEqual(preferences["project:b"].pomodoro, { focusSeconds: 1800, breakSeconds: 600, totalSessions: 3 });
  assert.equal(preferences["project:c"], undefined);
});
it("recovers from corrupt storage and invalid settings without losing valid project selections", () => {
  for (const raw of [null, "invalid", "null", "[]", "42"]) assert.deepEqual(parseTimerPreferences(raw), {});
  const preferences = parseTimerPreferences(JSON.stringify({ a: { mode: "countdown", minutes: null, pomodoro: {} }, b: null }));
  assert.equal(preferences.a.mode, "countdown");
  assert.equal(preferences.a.minutes, 25);
  assert.deepEqual(preferences.a.pomodoro, defaultTimerPreferences.pomodoro);
  assert.deepEqual(preferences.b, defaultTimerPreferences);
});
