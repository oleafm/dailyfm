import { Task } from "@/lib/prototype/types";
import { isValidDueDate, taskDueStatus } from "@/lib/prototype/task-dates";
import { prettyDate, relativeDay } from "@/lib/prototype/seed";

export default function TaskDueDate({ task, today = relativeDay(0) }: { task: Task; today?: string }) {
  if (!isValidDueDate(task.dueDate)) return null;
  const status = taskDueStatus(task, today);
  const label = status === "overdue" ? "Overdue · " : status === "today" ? "Due today · " : "Due ";
  return <div className="self-start"><span className={`inline-flex max-w-full items-center gap-1 rounded-md border border-solid px-2 py-1 text-[10px] leading-tight ${status === "overdue" ? "border-ink bg-canvas font-semibold text-ink" : status === "today" ? "border-accent bg-accent-soft font-semibold text-ink" : "border-line text-secondary"}`}>
    {label}<time dateTime={task.dueDate}>{prettyDate(task.dueDate, { month: "short", day: "numeric", year: "numeric" })}</time>
  </span></div>;
}
