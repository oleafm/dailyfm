import { it } from "node:test";
import assert from "node:assert/strict";
import { emptyAccount } from "../src/lib/account/repository";
import { changeTaskStatus, editTaskSession, projectCompletions, taskHistory, taskStatus } from "../src/lib/prototype/tasks";
import { ActiveTimer, Task } from "../src/lib/prototype/types";
const task: Task = {id:"stripe",title:"Integrate Stripe",area:"do",category:"Work",completed:false,description:"Checkout and receipts",notes:[{id:"n",text:"Initial research",createdAt:"2026-10-28T10:00:00Z"}]};
const fresh=()=>({...emptyAccount({id:"owner",user_metadata:{}}),tasks:[{...task}, {...task,id:"other",title:"Another task",notes:[]}]});
const now=Date.parse("2026-10-29T10:30:00Z");
const timer:ActiveTimer={taskId:"stripe",startedAt:"2026-10-29T10:00:00Z",elapsed:60,runningSince:now-120000};
it("completes a task and saves only focused time from its running session atomically",()=>{
 const original=fresh();const result=changeTaskStatus(original,"stripe","done",timer,now,()=>"session");
 assert.equal(result.tasks[0].completed,true);assert.equal(taskStatus(result.tasks[0]),"done");assert.equal(result.sessions[0].taskId,"stripe");assert.equal(result.sessions[0].durationSeconds,180);assert.equal(result.sessions[0].endedAt,new Date(now).toISOString());assert.equal(result.activities.length,2);assert.equal(result.activities.find(a=>a.kind==="session")?.minutes,3);assert.equal(original.sessions.length,0);assert.deepEqual(result.tasks[0].notes,task.notes);assert.equal(result.tasks[0].description,task.description);
});
it("saves a paused session without counting the pause and respects a captured finish time",()=>{
 const result=changeTaskStatus(fresh(),"stripe","done",{...timer,elapsed:75,runningSince:null,endedAt:"2026-10-29T10:20:00Z"},now,()=>"paused");assert.equal(result.sessions[0].durationSeconds,75);assert.equal(result.sessions[0].endedAt,"2026-10-29T10:20:00Z");
});
it("does not duplicate sessions on repeated Done and reopening preserves history",()=>{
 const first=changeTaskStatus(fresh(),"stripe","done",timer,now,()=>"first");const repeated=changeTaskStatus(first,"stripe","done",timer,now,()=>"second");assert.equal(repeated.sessions.length,1);assert.equal(repeated.activities.filter(a=>a.kind==="task").length,1);
 const reopened=changeTaskStatus(repeated,"stripe","todo",null,now,()=>"unused");assert.equal(reopened.tasks[0].completed,false);assert.equal(reopened.sessions.length,1);assert.equal(reopened.activities.filter(a=>a.kind==="task").length,0);
});
it("does not save or affect another task’s active timer",()=>{const result=changeTaskStatus(fresh(),"other","done",timer,now,()=>"unused");assert.equal(result.sessions.length,0);assert.equal(result.tasks[0].completed,false);assert.equal(result.tasks[1].completed,true);});
it("totals only this task’s saved sessions across all dates and excludes pauses/activity mirrors",()=>{
 let state=changeTaskStatus(fresh(),"stripe","done",timer,now,()=>"a");state=changeTaskStatus(state,"stripe","todo",null,now,()=>"unused");state=changeTaskStatus(state,"stripe","done",{...timer,startedAt:"2026-10-28T09:00:00Z",elapsed:45,runningSince:null},now-86400000,()=>"b");
 const history=taskHistory(state,"stripe");assert.equal(history.sessions.length,2);assert.equal(history.seconds,225);assert.equal(history.days,2);assert.equal(taskHistory(state,"other").seconds,0);
});
it("corrects session attribution and its activity mirror without changing elapsed time",()=>{
 const state=changeTaskStatus(fresh(),"stripe","done",timer,now,()=>"a");const edited=editTaskSession(state,"a","other","Updated session note");assert.equal(taskHistory(edited,"stripe").seconds,0);assert.equal(taskHistory(edited,"other").seconds,180);assert.equal(edited.activities.find(a=>a.id==="session-a")?.note,"Updated session note");assert.equal(edited.sessions[0].endedAt,state.sessions[0].endedAt);assert.equal(state.sessions[0].taskId,"stripe");assert.equal(editTaskSession(state,"a","missing","note"),state);
});
it("understands legacy tasks and does not infer completion from missing optional fields",()=>{assert.equal(taskStatus(task),"todo");assert.equal(taskStatus({...task,status:"in_progress"}),"in_progress");assert.equal(taskStatus({...task,completed:true}),"done");});

it("project proof includes only this project’s tasks completed on the requested day",()=>{
  const state=fresh();state.tasks[0]={...state.tasks[0],projectId:"p",completed:true};state.tasks[1]={...state.tasks[1],projectId:"q",completed:true};
  state.activities=[{id:"task-stripe",title:"Stripe",date:"2026-10-30",area:"do",category:"Work",kind:"task",minutes:0,source:"manual",projectId:"p"},
    {id:"task-other",title:"Other",date:"2026-10-30",area:"do",category:"Work",kind:"task",minutes:0,source:"manual",projectId:"q"},
    {id:"milestone-old",title:"Legacy milestone",date:"2026-10-30",area:"do",category:"Work",kind:"task",minutes:0,source:"manual",projectId:"p"}];
  assert.deepEqual(projectCompletions(state,"p","2026-10-30").map(a=>a.id),["task-stripe"]);
  assert.equal(projectCompletions(state,"p","2026-10-29").length,0);
  state.tasks[0].completed=false;assert.equal(projectCompletions(state,"p","2026-10-30").length,0);
});

import { isValidDueDate, prioritizeDueTasks, taskDueStatus } from "../src/lib/prototype/task-dates";
it("validates optional date-only deadlines including leap years",()=>{
 for(const date of ["2026-12-09","2024-02-29","1000-01-01","9999-12-31"])assert(isValidDueDate(date));
 for(const date of [undefined,"","2026-02-29","2026-02-30","2026-13-01","2026-1-09","2026-12-09T00:00:00Z","0000-01-01"])assert(!isValidDueDate(date));
});
it("derives overdue and due-today states without replacing the task lifecycle",()=>{
 const dated={...task,dueDate:"2026-12-09",status:"in_progress" as const};
 assert.equal(taskDueStatus(dated,"2026-12-08"),"upcoming");assert.equal(taskDueStatus(dated,"2026-12-09"),"today");assert.equal(taskDueStatus(dated,"2026-12-10"),"overdue");assert.equal(taskStatus(dated),"in_progress");
 assert.equal(taskDueStatus({...dated,completed:true},"2026-12-10"),null);assert.equal(taskDueStatus({...dated,archivedAt:"2026-12-10"},"2026-12-10"),null);assert.equal(taskDueStatus(task,"2026-12-10"),null);assert.equal(taskDueStatus({...task,dueDate:"bad"},"2026-12-10"),null);
});
it("puts all overdue tasks oldest first, then today, before other tasks without mutating input",()=>{
 const items=[{...task,id:"undated"},{...task,id:"future",dueDate:"2026-12-11"},{...task,id:"today",dueDate:"2026-12-09"},{...task,id:"recent",dueDate:"2026-12-08"},{...task,id:"oldest",dueDate:"2026-11-20"},{...task,id:"tie",dueDate:"2026-12-08"}];const before=items.map(t=>t.id);
 assert.deepEqual(prioritizeDueTasks(items,"2026-12-09").map(t=>t.id),["oldest","recent","tie","today","undated","future"]);assert.deepEqual(items.map(t=>t.id),before);
 assert.equal(prioritizeDueTasks(items,"2026-12-10")[3].id,"today");
});
it("preserves due dates through completion, reopening and archiving without showing completed tasks overdue",()=>{
 const s=fresh();s.tasks[0].dueDate="2026-10-28";
 const done=changeTaskStatus(s,"stripe","done",null,now,()=>"unused");assert.equal(done.tasks[0].dueDate,"2026-10-28");assert.equal(taskDueStatus(done.tasks[0],"2026-10-29"),null);
 const reopened=changeTaskStatus(done,"stripe","todo",null,now,()=>"unused");assert.equal(taskDueStatus(reopened.tasks[0],"2026-10-29"),"overdue");assert.equal(taskDueStatus({...reopened.tasks[0],archivedAt:"2026-10-29"},"2026-10-29"),null);
});
