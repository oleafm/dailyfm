import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { emptyAccount } from "../src/lib/account/repository";
import { chronologicalActivities, displayTime, finishSession, parseFocusedDuration, SessionDetails } from "../src/lib/prototype/sessions";
import { ActiveTimer, Activity } from "../src/lib/prototype/types";
import { dateKey } from "../src/lib/prototype/seed";

const fresh = () => emptyAccount({ id: "11111111-1111-4111-8111-111111111111", email: "person@example.test", user_metadata: {} });
const timer: ActiveTimer = { startedAt: "2026-10-25T09:00:00.000Z", endedAt: "2026-10-25T09:30:00.000Z", elapsed: 120, runningSince: null, area: "do" };
const details: SessionDetails = { title: "Focused work", area: "do", category: "Work", note: "Done" };
describe("immediate focus and accurate time history", () => {
  it("saves a session without requiring a task or project", () => {
    const saved = finishSession(fresh(), timer, 120, details, () => "session");
    assert.equal(saved.tasks.length, 0);
    assert.equal(saved.projects.length, 0);
    assert.equal(saved.sessions[0].taskId, undefined);
    assert.equal(saved.sessions[0].title, "Focused work");
    assert.equal(saved.activities.length, 1);
  });
  it("keeps real start/end times separately from focused duration and pauses", () => {
    const saved = finishSession(fresh(), timer, 120, details, () => "session");
    assert.equal(saved.sessions[0].durationSeconds, 120);
    assert.equal(saved.sessions[0].startedAt, timer.startedAt);
    assert.equal(saved.sessions[0].endedAt, timer.endedAt);
    assert.equal(saved.activities[0].minutes, 2);
    assert.equal(saved.activities[0].endedAt, timer.endedAt);
  });
  it("creates project and task only on finish, linking both records atomically", () => {
    const original = fresh();
    let id = 0;
    const saved = finishSession(original, timer, 120, { ...details, createTask: true, newProjectName: "New project", category: "Create" }, () => `id-${++id}`);
    assert.equal(original.projects.length, 0);
    assert.equal(original.tasks.length, 0);
    assert.equal(saved.projects[0].name, "New project");
    assert.equal(saved.tasks[0].projectId, saved.projects[0].id);
    assert.equal(saved.sessions[0].taskId, saved.tasks[0].id);
    assert.equal(saved.activities[0].projectId, saved.projects[0].id);
    assert.equal(saved.activities[0].category, "Create");
  });
  it("links an existing task without creating duplicates", () => {
    const state = fresh();
    state.tasks.push({ id: "task", title: "Existing", area: "be", category: "Rest", completed: false });
    const saved = finishSession(state, timer, 65, { ...details, taskId: "task", area: "be", category: "Rest" }, () => "session");
    assert.equal(saved.tasks.length, 1);
    assert.equal(saved.sessions[0].taskId, "task");
    assert.equal(saved.activities[0].area, "be");
  });
  it("uses the captured finish date, even when the form is saved later", () => {
    const saved = finishSession(fresh(), timer, 120, details, () => "session");
    assert.equal(saved.sessions[0].date, dateKey(new Date(timer.endedAt!)));
  });
  it("sorts mixed Do/Be entries by exact start time without mutating history", () => {
    const activity = (id: string, start: string, area: "do" | "be"): Activity => ({ id, title: id, startedAt: start, date: "2026-10-25", area, category: "Work", kind: "session", minutes: 1, source: "timer" });
    const activities = [activity("later", "2026-10-25T15:00:00Z", "do"), activity("first", "2026-10-25T09:00:00Z", "be"), activity("middle", "2026-10-25T12:00:00Z", "do")];
    assert.deepEqual(chronologicalActivities(activities).map((a) => a.id), ["first", "middle", "later"]);
    assert.equal(activities[0].id, "later");
  });
  it("uses legacy starts but never invents missing ends from summed time", () => {
    const activity: Activity = { id: "session-old", title: "Legacy", date: "2026-10-25", area: "do", category: "Work", kind: "session", minutes: 5, source: "timer" };
    const result = chronologicalActivities([activity], [{ id: "old", taskId: "task", startedAt: timer.startedAt, durationSeconds: 300, date: activity.date, note: "" }]);
    assert.equal(result[0].startedAt, timer.startedAt);
    assert.equal(result[0].endedAt, undefined);
    assert.equal(activity.startedAt, undefined);
  });
});

 it("formats local clock times as hh:mm am/pm without changing stored timestamps", () => {
   assert.equal(displayTime(new Date(2026, 9, 28, 19, 16, 35).toISOString()), "07:16 pm");
   assert.equal(displayTime(new Date(2026, 9, 28, 0, 5, 50).toISOString()), "12:05 am");
   assert.equal(displayTime(new Date(2026, 9, 28, 12, 9, 0).toISOString()), "12:09 pm");
 });

it("accepts hh:mm:ss focused durations and rejects malformed or zero values",()=>{
  assert.equal(parseFocusedDuration("01:20:05"),4805);assert.equal(parseFocusedDuration("100:00:00"),360000);
  for(const value of ["", "00:00:00", "-1:00:00", "01:60:00", "01:10:99", "one hour", "1:2:3"])assert.equal(parseFocusedDuration(value),null);
});
it("stores corrected focus duration and its original measurement while preserving start/end times",()=>{
  const state=finishSession(fresh(),timer,120,{...details,durationSeconds:60},()=>"corrected");
  assert.equal(state.sessions[0].durationSeconds,60);assert.equal(state.sessions[0].originalDurationSeconds,120);assert.equal(state.sessions[0].durationAdjusted,true);assert.equal(state.activities[0].minutes,1);assert.equal(state.sessions[0].startedAt,timer.startedAt);assert.equal(state.sessions[0].endedAt,timer.endedAt);
});
it("rejects negative, zero, fractional, non-finite, or unsafe focused duration",()=>{
  for(const durationSeconds of [0,-1,0.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>finishSession(fresh(),timer,120,{...details,durationSeconds},()=>"invalid"),/positive whole number/);
});

it("saving a reviewed task session adds a log and leaves the task open",()=>{
  const state=fresh();state.tasks=[{id:"task",title:"Integrate Stripe",area:"do",category:"Work",completed:false}];
  const result=finishSession(state,timer,120,{...details,taskId:"task",durationSeconds:90},()=>"reviewed");
  assert.equal(result.tasks[0].completed,false);assert.equal(result.tasks[0].status,"in_progress");assert.equal(result.sessions[0].taskId,"task");assert.equal(result.sessions[0].durationSeconds,90);assert.equal(result.activities.filter(activity=>activity.kind==="task").length,0);
});

it("allows adding missed time while retaining actual timestamps and measured duration",()=>{
  for (const mode of ["stopwatch", "countdown"] as const) {
    const shortTimer = { ...timer, mode, startedAt: "2026-10-28T10:35:00Z", endedAt: "2026-10-28T10:36:00Z", elapsed: 60, runningSince: null };
    const state = finishSession(fresh(), shortTimer, 60, { ...details, durationSeconds: 908 }, () => mode);
    assert.equal(state.sessions[0].durationSeconds, 908);
    assert.equal(state.sessions[0].originalDurationSeconds, 60);
    assert.equal(state.sessions[0].durationAdjusted, true);
    assert.equal(state.sessions[0].startedAt, shortTimer.startedAt);
    assert.equal(state.sessions[0].endedAt, shortTimer.endedAt);
    assert.equal(state.activities[0].minutes, 908 / 60);
    assert.equal(state.activities[0].startedAt, shortTimer.startedAt);
    assert.equal(state.activities[0].endedAt, shortTimer.endedAt);
  }
});
it("creates a task with an optional deadline from the finish form without changing existing task deadlines",()=>{
 let id=0;const created=finishSession(fresh(),timer,120,{...details,createTask:true,newTaskDueDate:"2026-12-09"},()=>String(++id));assert.equal(created.tasks[0].dueDate,"2026-12-09");assert.equal(created.sessions[0].taskId,created.tasks[0].id);
 const linked=finishSession(created,timer,120,{...details,taskId:created.tasks[0].id,newTaskDueDate:"2027-01-01"},()=>"next");assert.equal(linked.tasks[0].dueDate,"2026-12-09");
 assert.throws(()=>finishSession(fresh(),timer,120,{...details,createTask:true,newTaskDueDate:"2026-02-30"},()=>"bad"),/valid task due date/);
});

it("saves optional session notes without asking for a description, using the task or project as its label", () => {
  const state = fresh();
  state.projects = [{ id: "project", name: "Portfolio", area: "do", category: "Work", description: "", color: "sage", milestones: [] }];
  state.tasks = [{ id: "task", title: "Write the case study", area: "do", category: "Work", projectId: "project", completed: false }];
  const cases = [
    { taskId: "task", projectId: "project", expected: "Write the case study" },
    { projectId: "project", expected: "Portfolio" },
    { newProjectName: "New project", expected: "New project" },
    { expected: "Focus session" },
  ];
  for (const assignment of cases) {
    for (const note of ["", "  Clarified the introduction.  "]) {
      let id = 0;
      const saved = finishSession(state, timer, 120, { ...assignment, area: "do", category: "Work", note }, () => `optional-${++id}`);
      assert.equal(saved.sessions[0].title, assignment.expected);
      assert.equal(saved.activities[0].title, assignment.expected);
      assert.equal(saved.sessions[0].note, note.trim());
      assert.equal(saved.activities[0].note, note.trim());
    }
  }
});
it("preserves older custom session titles and notes when adding another session", () => {
  const previous = finishSession(fresh(), timer, 120, { ...details, title: "Reworked the introduction", note: "Keep the shorter version" }, () => "old");
  const saved = finishSession(previous, timer, 60, { area: "do", category: "Work", note: "" }, () => "new");
  assert.equal(saved.sessions[0].title, "Reworked the introduction");
  assert.equal(saved.sessions[0].note, "Keep the shorter version");
  assert.equal(saved.sessions[1].title, "Focus session");
});
it("still requires a name only when the review creates a new task", () => {
  assert.throws(() => finishSession(fresh(), timer, 120, { area: "do", category: "Work", createTask: true, note: "" }, () => "invalid"), /new task a name/);
  let id = 0;
  const saved = finishSession(fresh(), timer, 120, { area: "do", category: "Work", createTask: true, title: "New task", note: "" }, () => String(++id));
  assert.equal(saved.tasks[0].title, "New task");
  assert.equal(saved.sessions[0].title, "New task");
  assert.equal(saved.sessions[0].note, "");
});
