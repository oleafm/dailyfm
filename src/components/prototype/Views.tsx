"use client";
import { useState } from "react";
import TaskDueDate from "./TaskDueDate";
import { prioritizeDueTasks } from "@/lib/prototype/task-dates";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  Compass,
  Feather,
  Footprints,
  Heart,
  Leaf,
  MapPin,
  Moon,
  Palette,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Sprout,
  Users,
} from "lucide-react";
import {
  Activity,
  Area,
  Challenge,
  ChallengeCompletion,
  Project,
  PrototypeState,
  Task,
  TimerSession,
} from "@/lib/prototype/types";
import { dateKey, duration, prettyDate, relativeDay } from "@/lib/prototype/seed";
import { chronologicalActivities, displayTime } from "@/lib/prototype/sessions";
import { Empty, SectionHeading } from "./UI";
import Illustration from "./Illustration";
import { clock } from "./TimerCard";
import { projectArea, projectCounts, projectsInArea } from "@/lib/prototype/projects";
import { projectCompletions, taskHistory } from "@/lib/prototype/tasks";

function ActivityTime({ activity }: { activity: Activity }) {
  const { startedAt, endedAt, recordedAt } = activity;
  const spansDays = startedAt && endedAt && dateKey(new Date(startedAt)) !== dateKey(new Date(endedAt));
  const time = (value: string) => <time dateTime={value}>{spansDays ? `${prettyDate(dateKey(new Date(value)))} · ` : ""}{displayTime(value)}</time>;
  return <span className="activity-time">{startedAt
    ? <>{time(startedAt)}{endedAt ? <> — {time(endedAt)}</> : " · End time not recorded"}</>
    : recordedAt ? <>Logged at {time(recordedAt)}</> : "Time not recorded"}</span>;
}

export function ActivityRows({ activities, sessions = [], onOpenTask }: { activities: Activity[]; sessions?: TimerSession[]; onOpenTask?: (id: string) => void }) {
  if (!activities.length)
    return (
      <Empty>A little breathing room. There’s nothing logged here yet.</Empty>
    );
  return (
    <div className="activity-list">
      {chronologicalActivities(activities, sessions).map((a) => (
        <article className="activity-row" key={a.id}>
          <span className={`activity-symbol ${a.area}`}>
            {a.area === "do" ? (
              <Feather size={15} />
            ) : a.category === "Move" ? (
              <Footprints size={16} />
            ) : (
              <Leaf size={16} />
            )}
          </span>
          <div>
            <h3>{onOpenTask && a.kind === "task" && a.id.startsWith("task-") ? <a href={`/tasks/${encodeURIComponent(a.id.slice(5))}`} onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault(); onOpenTask(a.id.slice(5));
            }}>{a.title}</a> : a.title}</h3>
            <p className="activity-meta">
              <span>{a.category}
              {a.distanceKm !== undefined ? ` · ${a.distanceKm} km` : ""}
              {a.minutes > 0 ? ` · ${duration(a.minutes)}` : ""}</span>
              <span aria-hidden="true"> · </span>
              <ActivityTime activity={a} />
            </p>
            {a.note && <p className="activity-note">“{a.note}”</p>}
          </div>
          <span className={`area-label ${a.area}`}>
            {a.area === "do" ? "Do" : "Be"}
          </span>
        </article>
      ))}
    </div>
  );
}
export function TaskList({
  tasks,
  onToggle,
  onFocus,
  onOpen,
  initialLimit = 10,
}: {
  tasks: Task[];
  initialLimit?: number;
  onToggle: (id: string) => void;
  onFocus: (id: string) => void;
  onOpen: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="task-list">
      {(expanded ? tasks : tasks.slice(0, initialLimit)).map((t) => (
        <div
          className={`task-row ${t.completed ? "completed" : ""}`}
          key={t.id}
        >
          <button
            className="task-check"
            aria-label={`${t.completed ? "Reopen" : "Complete"} ${t.title}`}
            aria-pressed={t.completed}
            disabled={!!t.archivedAt}
            onClick={() => onToggle(t.id)}
          >
            {t.completed && <Check size={13} />}
          </button>
          <div>
            <a href={`/tasks/${encodeURIComponent(t.id)}`} onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault(); onOpen(t.id);
            }}>{t.title}</a>
            <small>{t.category}</small>
            <TaskDueDate task={t} />
          </div>
          {!t.completed && !t.archivedAt && (
            <button
              className="task-play"
              aria-label={`Focus on ${t.title}`}
              onClick={() => onFocus(t.id)}
            >
              <Play size={14} />
            </button>
          )}
        </div>
      ))}
      {tasks.length > initialLimit && <button className="text-button inline-flex items-center justify-center gap-[9px] px-0 py-[5px] text-[11px] font-semibold leading-[1.5] text-[#333] task-view-more" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Show less" : `View more (${tasks.length - initialLimit})`} <ArrowRight size={14} /></button>}
      {!tasks.length && (
        <Empty>A fresh page. Add something you want to make time for.</Empty>
      )}
    </div>
  );
}
export function PlanCard({
  area,
  tasks,
  onToggle,
  onFocus,
  onNew,
  onCategory,
  onOpen,
}: {
  area: Area;
  tasks: Task[];
  onToggle: (id: string) => void;
  onFocus: (id: string) => void;
  onNew: () => void;
  onCategory: (category: string) => void;
  onOpen: (id: string) => void;
}) {
  if (area === "be") return (
    <section className="card min-w-0 rounded-panel border border-solid border-card bg-surface p-[26px] plan-card activity-log-card">
      <div className="activity-log-heading">
        <SectionHeading title="Forgot to log an activity?" />
        <button className="primary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-ink text-white px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold" onClick={onNew}>
          <Plus size={16} aria-hidden="true" /> Log an activity
        </button>
      </div>
      <p className="activity-log-description">Add something you’ve already done, today or on an earlier date.</p>
      <div className="category-strip" aria-label="Log an activity by category">
        {[
          { label: "Move", icon: Footprints },
          { label: "Learn", icon: BookOpen },
          { label: "Reading", icon: BookOpen },
          { label: "Create", icon: Palette },
          { label: "Explore", icon: Compass },
          { label: "People", icon: Users },
          { label: "Reflect", icon: Feather },
          { label: "Rest", icon: Moon },
        ].map(({ label, icon: Icon }) => (
          <button key={label} onClick={() => onCategory(label)}>
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </section>
  );
  return (
    <section className="card min-w-0 rounded-panel border border-solid border-card bg-surface p-[26px] plan-card">
      <SectionHeading
        eyebrow="A LITTLE INTENTION"
        title="One small step."
        action="Add a task"
        onAction={onNew}
      />
      <TaskList
        key={area}
        initialLimit={5}
        tasks={prioritizeDueTasks(tasks.filter((t) => t.area === area && !t.archivedAt && !t.completed), relativeDay(0))}
        onToggle={onToggle}
        onFocus={onFocus}
        onOpen={onOpen}
      />
      <p className="card-footnote">
        A plan is an invitation. You can change your mind.
      </p>
    </section>
  );
}
export function ReflectionCard({
  done,
  onClick,
}: {
  done: boolean;
  onClick: () => void;
}) {
  return (
    <section className="reflection-card">
      <div className="reflection-illustration">
        <Illustration kind="balance" />
      </div>
      <p className="eyebrow">A MOMENT FOR YOURSELF</p>
      <h2>{done ? "You made room for you." : "How are you, really?"}</h2>
      <p>
        {done
          ? "Your thoughts have a home here. Come back whenever you need."
          : "Not what you did. Not what’s next. Just you, right now."}
      </p>
      <button className="text-button inline-flex items-center justify-center gap-[9px] px-0 py-[5px] text-[11px] font-semibold leading-[1.5] text-[#333]" onClick={onClick}>
        {done ? "Revisit your check-in" : "A two-minute check-in"}
        <ArrowUpRight size={16} />
      </button>
    </section>
  );
}
export function ChallengeTeaser({
  challenge,
  completions,
  onClick,
}: {
  challenge: Challenge;
  completions: ChallengeCompletion[];
  onClick: () => void;
}) {
  const count = completions.filter(
    (c) =>
      c.challengeId === challenge.id && c.date.slice(0, 7) === challenge.month,
  ).length;
  return (
    <button className="challenge-teaser" onClick={onClick}>
      <div className="teaser-art">
        <Illustration kind="door" />
        <span className="image-pill">
          <Compass size={12} />
          {prettyDate(relativeDay(0), { month: "long" })} invitation
        </span>
      </div>
      <div className="teaser-copy">
        <span className="eyebrow">A LITTLE OUTSIDE THE EVERYDAY</span>
        <h2>{challenge.title}</h2>
        <p>{challenge.description}</p>
        <div className="challenge-progress">
          <span>
            {Array.from({ length: challenge.target }, (_, i) => (
              <i key={i} className={i < count ? "filled" : ""} />
            ))}
          </span>
          <small>
            {count} of {challenge.target} experiences
          </small>
          <ArrowUpRight size={17} />
        </div>
      </div>
    </button>
  );
}
function ProjectLogNote({ note, onSave }: { note?: string; onSave: (note: string) => void }) {
  const [editing, setEditing] = useState(false);
  return editing ? (
    <form className="form flex flex-col gap-[22px] project-note-form" onSubmit={event => {
      event.preventDefault();
      onSave(String(new FormData(event.currentTarget).get("note") || ""));
      setEditing(false);
    }}>
      <label>Note<textarea name="note" defaultValue={note} maxLength={1000} rows={2} autoFocus /></label>
      <div className="project-note-actions">
        <button className="primary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-ink text-white px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold" type="submit">Save note</button>
        <button className="secondary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-white text-[#333] border border-solid border-[#dedede] px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold" type="button" onClick={() => setEditing(false)}>Discard changes</button>
      </div>
    </form>
  ) : (
    <button className="project-note-edit secondary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-white text-[#333] border border-solid border-[#dedede] px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold" onClick={() => setEditing(true)}>
      <Pencil size={14} aria-hidden="true" />{note ? "Edit note" : "Add a note"}
    </button>
  );
}

export function ProjectsView({
  state,
  area,
  selected,
  onSelect,
  onNew,
  onToggleTask,
  onFocus,
  onNewTask,
  onOpenTask,
  onProjectFocus,
  onCompleteProject,
  onSessionNote,
  activeTimerProject,
}: {
  state: PrototypeState;
  area: Area;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onNew: () => void;
  onToggleTask: (id: string) => void;
  onFocus: (id: string) => void;
  onNewTask: () => void;
  onOpenTask: (id: string) => void;
  onProjectFocus: (id: string) => void;
  onCompleteProject: (id: string, completed: boolean) => void;
  onSessionNote: (projectId: string, sessionId: string, note: string) => void;
  activeTimerProject?: string;
}) {
  const project = state.projects.find((p) => p.id === selected);
  const [taskFilter, setTaskFilter] = useState("open");
  const [allCompleted, setAllCompleted] = useState(false);
  const [projectFilter, setProjectFilter] = useState("active");
  const [allLogs, setAllLogs] = useState(false);
  const counts = projectCounts(state.projects, area);
  const evidence = (p: Project) => {
    const acts = state.activities.filter((a) => a.projectId === p.id);
    const sessions = state.sessions.filter(s => s.projectId === p.id);
    return {
      minutes: sessions.reduce((sum,s) => sum + s.durationSeconds / 60,0) + acts.filter(a => a.kind !== "session").reduce((sum,a) => sum+a.minutes,0),
      sessions: sessions.length,
      days: new Set(
        [...acts, ...sessions].filter((a) => a.date >= relativeDay(-6) && a.date <= relativeDay(0)).map((a) => a.date),
      ).size,
      tasks: state.tasks.filter((t) => t.projectId === p.id && t.completed)
        .length,
      latest: [...acts].sort((a, b) => b.date.localeCompare(a.date))[0],
    };
  };
  if (project) {
    const stats = evidence(project);
    const isBe = projectArea(project) === "be";
    const logs = state.sessions.filter(s => s.projectId === project.id).sort((a,b) => b.startedAt.localeCompare(a.startedAt));
    const completedToday = projectCompletions(state, project.id, relativeDay(0));
    return (
      <>
        <button
          className="text-button inline-flex items-center justify-center gap-[9px] px-0 py-[5px] text-[11px] font-semibold leading-[1.5] text-[#333] back-link"
          onClick={() => onSelect(null)}
        >
          <ArrowLeft size={15} />
          All projects
        </button>
        <div className="page-intro intro-with-action">
          <div><p className="eyebrow">SOMETHING YOU’RE BUILDING</p>
          <h1>
            {project.name}
            <span className={`project-dot ${project.color}`} />
          </h1>
          <p>{project.description}</p></div>
          <div className="project-header-actions">
            {!project.completedAt && <button className="project-focus-button" onClick={() => onProjectFocus(project.id)}><span className="sidebar-focus-play"><Play size={15} aria-hidden="true" /></span>Start project focus</button>}
            <button className="secondary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-white text-[#333] border border-solid border-[#dedede] px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold" disabled={!project.completedAt && activeTimerProject === project.id} title={activeTimerProject === project.id ? "Save or reset the current timer before completing this project" : undefined} onClick={() => onCompleteProject(project.id, !project.completedAt)}>{project.completedAt ? "Reopen project" : "Complete project"}</button>
          </div>
        </div>
        <div className="project-stat-grid">
          {[
            { value: duration(stats.minutes), label: "intentional time" },
            { value: stats.sessions, label: "focus sessions" },
            { value: `${stats.days} of 7`, label: "days with activity" },
            isBe ? { value: project.completedAt ? "Completed" : "Active", label: "project status" } : { value: stats.tasks, label: "tasks completed" },
          ].map((s) => (
            <div className="card min-w-0 rounded-panel border border-solid border-card bg-surface p-[26px]" key={s.label}>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
        {isBe ? <section className="card min-w-0 rounded-panel border border-solid border-card bg-surface p-[26px] project-time-logs">
          <SectionHeading eyebrow="TIME FOR LIFE" title="Your time logs." />
          {logs.length ? <>{(allLogs ? logs : logs.slice(0, 10)).map(session => <article className="project-log" key={session.id}>
            <div className="project-log-heading"><div><h3>{session.title || project.name}</h3><p>{prettyDate(session.date)} · {displayTime(session.startedAt)}{session.endedAt ? ` — ${displayTime(session.endedAt)}` : " · End time not recorded"}</p></div><strong>{clock(session.durationSeconds)}</strong></div>
            {session.note && <p className="project-log-note">{session.note}</p>}
            <ProjectLogNote note={session.note} onSave={note => onSessionNote(project.id, session.id, note)} />
          </article>)}{logs.length > 10 && <button className="text-button inline-flex items-center justify-center gap-[9px] px-0 py-[5px] text-[11px] font-semibold leading-[1.5] text-[#333]" onClick={() => setAllLogs(!allLogs)}>{allLogs ? "Show less" : "View all logs"}</button>}</> : <Empty>Start a project focus session. Your time and notes will appear here.</Empty>}
        </section> : <div className="detail-grid project-workspace">
          <section className="card min-w-0 rounded-panel border border-solid border-card bg-surface p-[26px] project-tasks">
            <div className="project-tasks-heading"><SectionHeading title="Tasks." />
              <button className="primary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-ink text-white px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold" onClick={onNewTask}><Plus size={16} />Add a Task</button>
            </div>
            <div className="filter-tabs project-task-filters" role="group" aria-label="Filter project tasks">{[["open", "Open"], ["done", "Done"], ["archived", "Archived"]].map(([value, label]) => <button key={value} className={taskFilter === value ? "active" : ""} aria-pressed={taskFilter === value} onClick={() => setTaskFilter(value)}>{label}</button>)}</div>
            <TaskList
              key={taskFilter}
              tasks={state.tasks.filter((task) => task.projectId === project.id && (taskFilter === "archived" ? !!task.archivedAt : !task.archivedAt && (taskFilter === "done" ? task.completed : !task.completed)))}
              onToggle={onToggleTask} onFocus={onFocus} onOpen={onOpenTask}
            />
          </section>
          <section className="card min-w-0 rounded-panel border border-solid border-card bg-surface p-[26px] project-journal">
            <SectionHeading eyebrow="PROOF OF PROGRESS" title="Completed today." />
            {completedToday.length ? <div className="activity-list">{(allCompleted ? chronologicalActivities(completedToday) : chronologicalActivities(completedToday).slice(0,10)).map((activity) => {
              const id = activity.id.slice(5);
              return <article className="activity-row completed-task-row" key={activity.id}>
                <span className="activity-symbol"><Check size={15} /></span>
                <div><h3><a href={`/tasks/${encodeURIComponent(id)}`} onClick={(event) => { if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return; event.preventDefault();onOpenTask(id); }}>{state.tasks.find((task) => task.id === id)?.title || activity.title}</a></h3>
                <p className="activity-meta">{activity.recordedAt ? <>Completed at <time dateTime={activity.recordedAt}>{displayTime(activity.recordedAt)}</time></> : "Completion time not recorded"}</p></div>
                <span className="task-tracked-total"><strong>{clock(taskHistory(state, id).seconds)}</strong><small>tracked</small></span>
              </article>;
            })}{!allCompleted && completedToday.length > 10 && <button className="text-button inline-flex items-center justify-center gap-[9px] px-0 py-[5px] text-[11px] font-semibold leading-[1.5] text-[#333] task-view-more" onClick={() => setAllCompleted(true)}>View more ({completedToday.length - 10}) <ArrowRight size={14} /></button>}</div> : <Empty>No tasks completed today yet. Completed tasks will appear here as you go.</Empty>}
          </section>
        </div>}
      </>
    );
  }
  return (
    <>
      <div className="page-intro intro-with-action">
        <div>
          <p className="eyebrow">MAKE SOMETHING MEANINGFUL</p>
          <h1>Work in progress.</h1>
          <p>Your active projects, completed chapters, and time well spent.</p>
        </div>
        <button className="primary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-ink text-white px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold" onClick={onNew}>
          <Plus size={16} />
          New project
        </button>
      </div>
      <div className="project-stat-grid project-overview-stats">
        {[{value: counts.active, label: "active projects"}, {value: counts.completed, label: "completed projects"}, {value: `${counts.percent}%`, label: "projects completed"}].map(stat => <div className="card min-w-0 rounded-panel border border-solid border-card bg-surface p-[26px]" key={stat.label}><strong>{stat.value}</strong><span>{stat.label}</span></div>)}
      </div>
      <div className="filter-tabs project-overview-filters" role="group" aria-label="Filter projects">{["active", "completed"].map(value => <button key={value} className={projectFilter === value ? "active" : ""} aria-pressed={projectFilter === value} onClick={() => setProjectFilter(value)}>{value === "active" ? "Active" : "Completed"}</button>)}</div>
      <div className="projects-grid">
        {projectsInArea(state.projects, area).filter(p => projectFilter === "completed" ? !!p.completedAt : !p.completedAt).map((p, index) => {
          const stats = evidence(p);
          return (
            <button
              className="project-card card min-w-0 rounded-panel border border-solid border-card bg-surface p-[26px]"
              key={p.id}
              onClick={() => onSelect(p.id)}
            >
              <div className="project-card-header">
                <div className="project-card-index">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <ArrowUpRight size={20} aria-hidden="true" />
                </div>
                <h2>{p.name}</h2>
                <div className="project-evidence">
                  <strong>
                    {duration(stats.minutes)}
                    <small>focused</small>
                  </strong>
                  <strong>
                    {stats.sessions}
                    <small>sessions</small>
                  </strong>
                  <strong>
                    {projectArea(p) === "be" ? stats.days : stats.tasks}
                    <small>{projectArea(p) === "be" ? "days this week" : "tasks done"}</small>
                  </strong>
                </div>
              </div>
              <div className="project-copy">
                {p.description && <p className="project-description">{p.description}</p>}
                <div className="project-last">
                  <span className={`project-dot ${p.color}`} />
                  Active {stats.days} of the last 7 days
                </div>
                <p className="last-note">
                  {stats.latest
                    ? `Last: ${stats.latest.title}`
                    : "Your first step is still ahead."}
                </p>
                <div className="project-milestones">
                  {p.completedAt ? "Completed project" : p.category || "Your own path, your own pace"}
                  <ChevronRight size={15} />
                </div>
              </div>
            </button>
          );
        })}
        <button className="new-project-card" onClick={onNew}>
          <Plus size={28} strokeWidth={1} />
          <h2>Room for a new idea.</h2>
          <p>It doesn’t need a perfect plan.</p>
        </button>
      </div>

    </>
  );
}
export function MemoriesView({
  state,
  onNew,
  onChallenge,
  onCompletion,
  onMemory,
}: {
  state: PrototypeState;
  onNew: () => void;
  onChallenge: (id: string) => void;
  onCompletion: (id: string) => void;
  onMemory: (id: string) => void;
}) {
  const [filter, setFilter] = useState("All");
  const entries = [...state.completions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter(
      (c) =>
        filter === "All" ||
        state.challenges.find((ch) => ch.id === c.challengeId)?.category ===
          filter,
    );
  const current = state.challenges.filter(
    (c) => c.month === relativeDay(0).slice(0, 7),
  );
  return (
    <>
      <div className="page-intro intro-with-action">
        <div>
          <p className="eyebrow">A LIFE THAT’S BEING LIVED</p>
          <h1>
            Little firsts.
            <br />
            <em>Lasting memories.</em>
          </h1>
          <p>Go somewhere. Try something. Keep a piece of it.</p>
        </div>
        <button className="secondary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-white text-[#333] border border-solid border-[#dedede] px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold" onClick={onNew}>
          <Plus size={16} />
          New invitation
        </button>
      </div>
      <SectionHeading
        eyebrow={prettyDate(relativeDay(0), {
          month: "long",
          year: "numeric",
        }).toUpperCase()}
        title="A little outside the everyday."
      />
      <div className="challenge-grid">
        {current.map((c) => {
          const count = state.completions.filter(
            (x) => x.challengeId === c.id && x.date.slice(0, 7) === c.month,
          ).length;
          return (
            <article className="card min-w-0 rounded-panel border border-solid border-card bg-surface p-[26px] challenge-card" key={c.id}>
              <span
                className={`challenge-category ${c.category.toLowerCase()}`}
              >
                {c.category === "Explore" ? (
                  <Compass size={14} />
                ) : c.category === "Build" ? (
                  <Feather size={14} />
                ) : (
                  <Sparkles size={14} />
                )}
                {c.category}
              </span>
              <button className="plain-title" onClick={() => onChallenge(c.id)}>
                <h2>{c.title}</h2>
              </button>
              <p>{c.description}</p>
              <div className="challenge-progress">
                <span>
                  {Array.from({ length: c.target }, (_, i) => (
                    <i key={i} className={i < count ? "filled" : ""} />
                  ))}
                </span>
                <small>
                  {count} of {c.target} experiences
                </small>
              </div>
              <button
                className="text-button inline-flex items-center justify-center gap-[9px] px-0 py-[5px] text-[11px] font-semibold leading-[1.5] text-[#333]"
                onClick={() => onCompletion(c.id)}
              >
                {count >= c.target
                  ? "Keep another memory"
                  : "Add an experience"}
                <Plus size={15} />
              </button>
            </article>
          );
        })}
      </div>
      <div className="gallery-heading">
        <div>
          <p className="eyebrow">YOUR MEMORY ARCHIVE</p>
          <h2>The days that stayed.</h2>
        </div>
        <div className="filter-tabs" aria-label="Filter memories">
          {["All", "Explore", "Build", "Stretch"].map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              className={filter === f ? "active" : ""}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      <div className="memory-grid">
        {entries.map((c) => (
          <button
            key={c.id}
            className="memory-card"
            onClick={() => onMemory(c.id)}
          >
            <span className="memory-category">
              {state.challenges.find((ch) => ch.id === c.challengeId)?.category || "A first"}
            </span>
            <p className="eyebrow">{prettyDate(c.date)}</p>
            <h3>{c.title}</h3>
            <p className="memory-note">{c.note}</p>
            <span className="memory-location">
              <MapPin size={12} />
              {c.location || "A little outside the everyday"}
              <ArrowUpRight size={15} />
            </span>
          </button>
        ))}
      </div>
      {!entries.length && (
        <Empty>Room for a first. Your memories will find a home here.</Empty>
      )}
      <div className="archive-summary">
        <div className="archive-year">
          <span className="year-echo" aria-hidden="true">{new Date().getFullYear()}</span>
          <span>{new Date().getFullYear()}</span>
        </div>
        <div className="archive-stats">
          <p>
            <strong>{state.completions.length}</strong> moments kept
          </p>
          <p>
            <strong>
              {
                new Set(
                  state.completions
                    .filter((c) => c.location)
                    .map((c) => c.location),
                ).size
              }
            </strong>{" "}
            places remembered
          </p>
        </div>
      </div>
    </>
  );
}
