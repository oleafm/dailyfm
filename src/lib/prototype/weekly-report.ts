import { addDays, format, parseISO, startOfWeek } from "date-fns";
import { Activity, Area, PrototypeState } from "./types";
import { recordedActivities } from "./weekly";
import { duration } from "./seed";

export type InsightScope = "all" | Area;
export type WeeklyObservation = { id: string; title: string; body: string; projectId?: string };
export const shiftDate = (date: string, days: number) => format(addDays(parseISO(date), days), "yyyy-MM-dd");
export const mondayOf = (date: string) => format(startOfWeek(parseISO(date), { weekStartsOn: 1 }), "yyyy-MM-dd");

function totals(activities: Activity[]) {
  return {
    minutes: activities.reduce((sum, a) => sum + Math.max(0, a.minutes), 0),
    focusMinutes: activities.filter(a => a.kind === "session").reduce((sum, a) => sum + Math.max(0, a.minutes), 0),
    sessions: activities.filter(a => a.kind === "session").length,
    tasks: activities.filter(a => a.kind === "task").length,
    activeDays: new Set(activities.map(a => a.date)).size,
    records: activities.length,
  };
}
export type WeeklyTotals = ReturnType<typeof totals>;
export function comparisonText(current: number, previous: number, unit: string, time = false) {
  if (!current && !previous) return "No records in either period";
  if (!previous) return `No ${time ? "time" : unit} recorded in the comparison period`;
  const difference = current - previous;
  if (Math.abs(difference) < .01) return "Same as the previous period";
  const amount = time ? duration(Math.abs(difference)) : `${Math.abs(difference)} ${Math.abs(difference) === 1 ? unit.replace(/s$/, "") : unit}`;
  return `${amount} ${difference > 0 ? "more" : "less"} than the previous period`;
}

/** Activity-only insights: never reads journal content, ratings, or check-in counts. */
export function buildWeeklyReport(state: PrototypeState, today: string, selectedWeek = today, scope: InsightScope = "all") {
  const currentMonday = mondayOf(today);
  const all = recordedActivities(state).filter(a => a.kind !== "reflection" && a.date <= today);
  const earliestWeek = mondayOf(all.reduce((first, a) => a.date < first ? a.date : first, today));
  const requested = mondayOf(selectedWeek);
  const start = requested > currentMonday ? currentMonday : requested < earliestWeek ? earliestWeek : requested;
  const weekEnd = shiftDate(start, 6);
  const end = weekEnd > today ? today : weekEnd;
  const previousStart = shiftDate(start, -7), previousEnd = shiftDate(end, -7);
  const scoped = all.filter(a => scope === "all" || a.area === scope);
  const recent = scoped.filter(a => a.date >= start && a.date <= end);
  const previous = scoped.filter(a => a.date >= previousStart && a.date <= previousEnd);
  const currentTotals = totals(recent), previousTotals = totals(previous);
  const categories = Array.from(new Set(recent.map(a => a.category))).map(name => {
    const items = recent.filter(a => a.category === name), before = previous.filter(a => a.category === name);
    return { name, ...totals(items), previousMinutes: totals(before).minutes };
  }).sort((a, b) => b.minutes - a.minutes || b.records - a.records || a.name.localeCompare(b.name));
  const projects = state.projects.map(project => ({ project, ...totals(recent.filter(a => a.projectId === project.id)) }))
    .filter(p => p.records).sort((a, b) => b.minutes - a.minutes || b.tasks - a.tasks || a.project.id.localeCompare(b.project.id));
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = shiftDate(start, i), items = recent.filter(a => a.date === date);
    return { date, future: date > end, do: totals(items.filter(a => a.area === "do")).minutes, be: totals(items.filter(a => a.area === "be")).minutes };
  });
  const observations: WeeklyObservation[] = [];
  const growingCategory = categories.filter(c => c.minutes > c.previousMinutes && c.minutes > 0)
    .sort((a, b) => (b.minutes - b.previousMinutes) - (a.minutes - a.previousMinutes) || a.name.localeCompare(b.name))[0];
  if (growingCategory) {
    const c = growingCategory;
    const title = /^(create|creative|creativity)$/i.test(c.name) ? "You made more room for creating."
      : /^(learn|learning|reading)$/i.test(c.name) ? `You made time for ${c.name.toLowerCase()}.` : `A little more room for ${c.name.toLowerCase()}.`;
    observations.push({ id: "category", title, body: `${duration(c.minutes)} logged across ${c.records} ${c.records === 1 ? "activity" : "activities"}. ${c.previousMinutes > 0 ? `${duration(c.minutes - c.previousMinutes)} more than the previous period.` : `No ${c.name.toLowerCase()} time was logged in the comparison period.`}` });
  }
  const project = projects[0];
  if (project) observations.push({ id: "project", projectId: project.project.id, title: `${project.project.name} kept moving.`, body: `${duration(project.minutes)} logged, ${project.sessions} focus ${project.sessions === 1 ? "session" : "sessions"}, and ${project.tasks} ${project.tasks === 1 ? "task" : "tasks"} completed across ${project.activeDays} ${project.activeDays === 1 ? "day" : "days"}. Each recorded step adds to its story.` });
  if (currentTotals.records) observations.push({ id: "consistency", title: currentTotals.tasks ? "Small steps became finished tasks." : "You left a little evidence behind.", body: `${currentTotals.tasks ? `${currentTotals.tasks} ${currentTotals.tasks === 1 ? "task" : "tasks"} completed. ` : ""}${currentTotals.records} recorded ${currentTotals.records === 1 ? "activity" : "activities"} across ${currentTotals.activeDays} ${currentTotals.activeDays === 1 ? "day" : "days"}. ${previousTotals.records ? comparisonText(currentTotals.activeDays, previousTotals.activeDays, "active days") + "." : "No activity recorded in the comparison period."}` });
  return { scope, start, end, weekEnd, previousStart, previousEnd, earliestWeek, isCurrent: start === currentMonday,
    canPrevious: start > earliestWeek, canNext: start < currentMonday, current: currentTotals, previous: previousTotals,
    days, categories, projects, observations: observations.slice(0, 3),
    headline: observations[0] || { id: "empty", title: "Nothing logged for this week yet.", body: "A quiet record is only part of the story. Your logged activities will appear here when you’re ready." } };
}
