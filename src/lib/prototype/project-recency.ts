import { activeProjectsInArea } from "./projects";
import { Area, PrototypeState } from "./types";

export type ProjectRecency = Record<string, number>;
export function parseProjectRecency(raw: string | null): ProjectRecency {
  try {
    const value: unknown = JSON.parse(raw || "null");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([, time]) => typeof time === "number" && Number.isFinite(time) && time > 0));
  } catch { return {}; }
}
const stamp = (value?: string) => value && Number.isFinite(Date.parse(value)) ? Date.parse(value) : 0;

/** Opening history is device-local; recorded activity supplies an initial ordering. */
export function jumpBackInProjects(state: PrototypeState, area: Area, recency: ProjectRecency) {
  const times = new Map(Object.entries(recency));
  const taskProjects = new Map(state.tasks.map(t => [t.id, t.projectId]));
  const add = (id: string | undefined, time: number) => { if (id) times.set(id, Math.max(times.get(id) || 0, time)); };
  const samples = new Set(state.activities.filter(a => a.source === "sample").map(a => `history-${a.id}`));
  for (const session of state.sessions) if (!samples.has(session.id)) add(session.projectId || taskProjects.get(session.taskId || ""), stamp(session.endedAt || session.startedAt));
  for (const a of state.activities) if (a.source !== "sample") add(a.projectId, stamp(a.recordedAt || a.endedAt || a.startedAt || `${a.date}T00:00:00`));
  for (const task of state.tasks) for (const note of task.notes || []) add(task.projectId, stamp(note.updatedAt || note.createdAt));
  return activeProjectsInArea(state.projects, area).map((project, index) => ({ project, index, time: times.get(project.id) || 0 }))
    .sort((a, b) => b.time - a.time || a.index - b.index).slice(0, 4).map(item => item.project);
}

/** Detect actual project/content changes rather than unrelated workspace saves. */
export function projectSignatures(state: PrototypeState): Record<string, string> {
  const sorted = <T extends { id: string }>(items: T[]) => [...items].sort((a, b) => a.id.localeCompare(b.id));
  return Object.fromEntries(state.projects.map(project => {
    const tasks = state.tasks.filter(task => task.projectId === project.id);
    const taskIds = new Set(tasks.map(t => t.id));
    return [project.id, JSON.stringify([project, sorted(tasks), sorted(state.sessions.filter(s => s.projectId === project.id || taskIds.has(s.taskId || ""))), sorted(state.activities.filter(a => a.projectId === project.id))])];
  }));
}
