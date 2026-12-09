import { Task } from "./types";

/** Date-only deadlines do not acquire a timezone or time of day. */
export function isValidDueDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function taskDueStatus(task: Task, today: string): "overdue" | "today" | "upcoming" | null {
  if (task.completed || task.archivedAt || !isValidDueDate(task.dueDate)) return null;
  return task.dueDate < today ? "overdue" : task.dueDate === today ? "today" : "upcoming";
}
export function prioritizeDueTasks(tasks: Task[], today: string): Task[] {
  const rank = (task: Task) => { const status = taskDueStatus(task, today); return status === "overdue" ? 0 : status === "today" ? 1 : 2; };
  return tasks.map((task, index) => ({ task, index, rank: rank(task) }))
    .sort((a, b) => a.rank - b.rank || (a.rank < 2 ? a.task.dueDate!.localeCompare(b.task.dueDate!) : 0) || a.index - b.index)
    .map(item => item.task);
}
