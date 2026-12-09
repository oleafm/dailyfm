"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Pencil, RotateCcw, Plus } from "lucide-react";
import { ActiveTimer, Area, Project, Task } from "@/lib/prototype/types";
import { displayTime, parseFocusedDuration, SessionDetails } from "@/lib/prototype/sessions";
import { clock } from "./TimerCard";
import AreaToggle from "./AreaToggle";
import { isValidDueDate } from "@/lib/prototype/task-dates";
import { projectArea, activeProjectsInArea, projectCategories } from "@/lib/prototype/projects";

export default function SessionFinishForm({ timer, seconds, tasks, projects, initialArea, onSave, onReset }: {
  timer: ActiveTimer; seconds: number; tasks: Task[]; projects: Project[]; initialArea: Area;
  onSave: (details: SessionDetails) => void; onReset: () => void;
}) {
  const pomodoroLogs = timer.mode === "pomodoro" ? timer.pomodoro?.logs || [] : null;
  const [selectedLogs, setSelectedLogs] = useState(() => pomodoroLogs?.map(log => log.id) || []);
  const [logDurations, setLogDurations] = useState<Record<string,string>>(() => Object.fromEntries(pomodoroLogs?.map(log => [log.id, clock(log.durationSeconds)]) || []));
  const selectedFocusSeconds = (pomodoroLogs || []).filter(log => selectedLogs.includes(log.id)).reduce((sum,log) => sum + (parseFocusedDuration(logDurations[log.id]) || 0),0);
  const original = tasks.find((task) => task.id === timer.taskId);
  const originalProject = projects.find((project) => project.id === (original?.projectId || timer.projectId));
  const [area, setArea] = useState<Area>(original?.area || (originalProject && projectArea(originalProject)) || initialArea);
  const [taskId, setTaskId] = useState(!originalProject?.completedAt ? original?.id || "" : "");
  const [title, setTitle] = useState(original?.title || originalProject?.name || "Focus session");
  const [projectId, setProjectId] = useState(originalProject && !originalProject.completedAt && projectArea(originalProject) === area ? originalProject.id : "");
  const [category, setCategory] = useState(original?.category || originalProject?.category || (area === "do" ? "Work" : "Rest"));
  const [note, setNote] = useState("");
  const [newTaskDueDate, setNewTaskDueDate] = useState("");
  const [projectName, setProjectName] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editingTime, setEditingTime] = useState(false);
  const [durationText, setDurationText] = useState(clock(Math.max(1, seconds)));
  const [confirmReset, setConfirmReset] = useState(false);
  const [error, setError] = useState("");
  const timeInput = useRef<HTMLInputElement>(null);
  useEffect(() => { if (editingTime) { timeInput.current?.focus(); timeInput.current?.select(); } }, [editingTime]);
  const categories = projectCategories(area);
  const availableProjects = activeProjectsInArea(projects, area);
  const hasProject = projectId === "__new" || availableProjects.some((project) => project.id === projectId);
  const projectTasks = tasks.filter((task) => task.projectId === projectId && task.area === area && !task.archivedAt && (!task.completed || task.id === original?.id));
  const linkedStandaloneTask = original?.id === taskId && original.area === area && (!projectId || original.projectId === projectId);
  const selectedTaskId = (hasProject || linkedStandaloneTask) && (linkedStandaloneTask || taskId === "__new" || projectTasks.some((task) => task.id === taskId)) ? taskId : "";
  const assignmentFields = <>
    <div className="session-assignment-row">
      <div className="session-area-field"><span id="session-area-label">Area</span>
        <AreaToggle label="Session area" value={area} onChange={(next) => {
          if (next === area) return;
          setArea(next); setTaskId(""); setProjectId(""); setProjectName(""); setCategory(next === "do" ? "Work" : "Rest");
        }} />
      </div>
      <label>Category<select aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)}>{Array.from(new Set([category, ...categories])).map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
    </div>
    <div className="session-project-field">
      <label>Project <span className="optional">optional</span><select aria-label="Project" value={projectId} onChange={(event) => { setProjectId(event.target.value); setTaskId(""); }}>
        <option value="">No project</option>{projectId === "__new" && <option value="__new">New project</option>}
        {availableProjects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
      </select></label>
      <button type="button" className="text-button inline-flex items-center justify-center gap-[9px] px-0 py-[5px] text-[11px] font-semibold leading-[1.5] text-[#333] session-new-project" onClick={() => {setProjectId(projectId === "__new" ? "" : "__new");setTaskId("");}}>{projectId !== "__new" && <Plus size={14} />}{projectId === "__new" ? "Cancel new project" : "Create new project"}</button>
      {projectId === "__new" && <label>New project name<input name="projectName" maxLength={80} value={projectName} onChange={(event) => setProjectName(event.target.value)} /></label>}
    </div>
    {area === "do" && hasProject && <div className="session-project-field session-task-field">
      <label>Task <span className="optional">optional</span><select aria-label="Task" value={selectedTaskId} onChange={(event) => {
        setTaskId(event.target.value);
        const task = projectTasks.find(task => task.id === event.target.value);
        if (task) { setTitle(task.title); setCategory(task.category); }
      }}>
        <option value="">No task</option>
        {taskId === "__new" && <option value="__new">New task from this session</option>}
        {projectTasks.map(task => <option key={task.id} value={task.id}>{task.title}</option>)}
      </select></label>
      {!projectTasks.length && projectId !== "__new" && <p className="form-hint">No open tasks in this project yet. You can create one below.</p>}
      <button type="button" className="text-button inline-flex items-center justify-center gap-[9px] px-0 py-[5px] text-[11px] font-semibold leading-[1.5] text-[#333] session-new-task" onClick={() => {
        setTaskId(taskId === "__new" ? "" : "__new");
        if (taskId !== "__new" && title === "Focus session") setTitle("");
      }}>{taskId !== "__new" && <Plus size={14} />}{taskId === "__new" ? "Cancel new task" : "Create new task"}</button>
    </div>}
    <label>{selectedTaskId === "__new" ? "New task name" : "What did you focus on?"}<input required value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} /></label>
    {selectedTaskId === "__new" && <label>Due date <span className="optional">optional</span><input type="date" min="1000-01-01" max="9999-12-31" value={newTaskDueDate} onChange={event => setNewTaskDueDate(event.target.value)} /></label>}
    {selectedTaskId === "__new" && <p className="form-hint">The task will be created in the selected project when you save, with this time linked to it.</p>}
  </>;
  return <form className="form flex flex-col gap-[22px] session-finish-form" onSubmit={(event) => {
    event.preventDefault();
    const duration = pomodoroLogs ? selectedFocusSeconds : parseFocusedDuration(durationText);
    if (pomodoroLogs && (!selectedLogs.length || pomodoroLogs.some(log => selectedLogs.includes(log.id) && (parseFocusedDuration(logDurations[log.id]) === null || parseFocusedDuration(logDurations[log.id])! > log.durationSeconds)))) { setError("Select focus logs and use hh:mm:ss within each log’s recorded duration."); return; }
    if (duration === null) { setEditingTime(true);setError("Use hh:mm:ss with a duration of at least 00:00:01.");return; }
    if (!title.trim()) { setError("Give this session a short name.");return; }
    if (projectId === "__new" && !projectName.trim()) { setError("Give the new project a name.");return; }
    if (selectedTaskId === "__new" && newTaskDueDate && !isValidDueDate(newTaskDueDate)) { setError("Choose a valid task due date."); return; }
    setError("");
    onSave({ title: title.trim(), area, category, durationSeconds: duration,
      pomodoroLogs: pomodoroLogs ? selectedLogs.map(id => ({ id, durationSeconds: parseFocusedDuration(logDurations[id])! })) : undefined,
      taskId: area === "do" && selectedTaskId && selectedTaskId !== "__new" ? selectedTaskId : undefined,
      newTaskDueDate: selectedTaskId === "__new" ? newTaskDueDate || undefined : undefined,
      createTask: area === "do" && selectedTaskId === "__new", projectId: projectId !== "__new" ? projectId || undefined : undefined,
      newProjectName: projectId === "__new" ? projectName.trim() : undefined, note });
  }}>
    <div className="session-receipt">
      <div className="session-time-tools">{!pomodoroLogs && <button type="button" className="icon-button inline-flex items-center justify-center size-8 rounded-[50%] p-0 text-[#777]" title="Edit focused time" aria-label="Edit focused time" aria-pressed={editingTime} onClick={() => {setEditingTime(!editingTime);setConfirmReset(false);}}><Pencil size={15} /></button>}<button type="button" className="icon-button inline-flex items-center justify-center size-8 rounded-[50%] p-0 text-[#777]" title="Reset timer" aria-label="Reset timer" aria-expanded={confirmReset} onClick={() => setConfirmReset(!confirmReset)}><RotateCcw size={15} /></button></div>
      <span className="session-date">{new Date(timer.startedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
      {pomodoroLogs ? <strong>{clock(selectedFocusSeconds)}</strong> : editingTime ? <input ref={timeInput} className="session-duration-input" aria-label="Focused duration" value={durationText} onChange={(event) => {setDurationText(event.target.value);setError("");}} placeholder="hh:mm:ss" autoComplete="off" spellCheck={false} /> : <strong>{durationText}</strong>}
      <span>{displayTime(timer.startedAt)}{timer.endedAt ? ` — ${displayTime(timer.endedAt)}` : ""}</span>
      <p className="form-hint">{pomodoroLogs ? "Selected focus time. Breaks and pauses are excluded." : editingTime ? "Edit focused time · hh:mm:ss. You can include time missed before starting the timer." : "Focused time excludes pauses."}</p>
      {!pomodoroLogs && parseFocusedDuration(durationText) !== null && parseFocusedDuration(durationText) !== Math.max(1, seconds) && <p className="form-hint">Timer measured {clock(Math.max(1, seconds))}. Your edited time will be saved; the start and finish times above stay as recorded.</p>}
      {confirmReset && <div className="session-reset-confirm" role="group" aria-label="Confirm timer reset"><p>Reset this session? No time will be saved.</p><div><button className="secondary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-white text-[#333] border border-solid border-[#dedede] px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold" type="button" onClick={onReset}>Reset</button><button className="text-button inline-flex items-center justify-center gap-[9px] px-0 py-[5px] text-[11px] font-semibold leading-[1.5] text-[#333]" type="button" onClick={() => setConfirmReset(false)}>Keep session</button></div></div>}
    </div>
    {pomodoroLogs && <fieldset className="pomodoro-log-picker"><legend>Choose focus logs to save</legend>
      <p className="form-hint">Your project, task and note below apply to the selected logs.</p>
      {pomodoroLogs.length ? pomodoroLogs.map(log => <div className="pomodoro-review-log" key={log.id}>
        <label className="pomodoro-log-choice"><input type="checkbox" aria-label={`Save focus session ${log.session}`} checked={selectedLogs.includes(log.id)} onChange={event => setSelectedLogs(event.target.checked ? [...selectedLogs, log.id] : selectedLogs.filter(id => id !== log.id))} /><span>Focus session {log.session}{!log.completed && <small>Partial session</small>}<small>{new Date(log.startedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · {displayTime(log.startedAt)} — {displayTime(log.endedAt)}</small></span></label>
        <input aria-label={`Focus session ${log.session} duration`} className="pomodoro-log-duration" value={logDurations[log.id]} disabled={!selectedLogs.includes(log.id)} onChange={event => setLogDurations({ ...logDurations, [log.id]: event.target.value })} placeholder="hh:mm:ss" />
      </div>) : <p className="form-hint">No focus time recorded yet. Reset to start a new Pomodoro.</p>}
    </fieldset>}
    {assignmentFields}
    <details className="session-extra-details" open={detailsOpen} onToggle={(event) => setDetailsOpen(event.currentTarget.open)}>
      <summary>Add details <span className="optional">optional</span></summary>
      <div className="session-extra-content">
        <label>A note<textarea aria-label="Session note" rows={2} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Anything you’d like to remember?" /></label>

      </div>
    </details>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="session-finish-actions"><button className="primary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-ink text-white px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold" type="submit" disabled={!!pomodoroLogs && !selectedLogs.length}>{pomodoroLogs ? "Save selected logs" : "Save time"} <ArrowRight size={16} /></button></div>
  </form>;
}
