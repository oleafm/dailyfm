import { it } from "node:test";
import assert from "node:assert/strict";
import { emptyAccount } from "../src/lib/account/repository";
import { weeklySummary } from "../src/lib/prototype/weekly";
import { Activity } from "../src/lib/prototype/types";
const fresh = () => emptyAccount({ id: "owner", user_metadata: {} });
const activity = (id: string, date: string, projectId?: string): Activity => ({ id, date, projectId, title: "Real work", area: "do", category: "Work", kind: "activity", source: "manual", minutes: 10 });
const summary = (state: ReturnType<typeof fresh>) => weeklySummary(state, "2026-10-22", "2026-10-28");
it("counts only real activities inside the inclusive seven-day window", () => {
  const state=fresh();state.activities=[activity("first","2026-10-22"),activity("last","2026-10-28"),activity("same-day","2026-10-28"),activity("old","2026-10-21"),activity("future","2026-10-29"),{...activity("sample","2026-10-25"),source:"sample"}];
  const result=summary(state);assert.equal(result.recent.length,3);assert.equal(result.activeDays,2);
});
it("counts reflection dates once and excludes old and future entries", () => {
  const state=fresh();state.checkIns=["2026-10-21","2026-10-22","2026-10-22","2026-10-28","2026-10-29"].map((date,i)=>({id:String(i),date,mood:6,movedForward:"",reflection:{id:String(i),date,text:""}}));
  assert.equal(summary(state).checkInDays,2);
});
it("selects the actual project with the most logged time and counts its active days", () => {
  const state=fresh();state.projects=[{id:"not-portfolio",name:"My real project",description:"",color:"sage",milestones:[]},{id:"other",name:"Another",description:"",color:"sage",milestones:[]}];
  state.activities=[activity("one","2026-10-22","not-portfolio"),activity("two","2026-10-22","not-portfolio"),activity("three","2026-10-28","not-portfolio"),activity("other","2026-10-28","other"),{...activity("old","2026-10-21","other"),minutes:500}];
  const project=summary(state).project!;assert.equal(project.project.name,"My real project");assert.equal(project.days,2);assert.equal(project.minutes,30);
});
it("does not treat project/task creation or unrelated activity as project work", () => {
  const state=fresh();state.projects=[{id:"project",name:"Unstarted",description:"",color:"sage",milestones:[]}];state.tasks=[{id:"task",title:"Do someday",area:"do",category:"Work",projectId:"project",completed:false}];state.activities=[activity("unrelated","2026-10-28"),activity("deleted","2026-10-28","removed")];
  assert.equal(summary(state).project,undefined);
});
it("includes saved sessions without mirrors and never double-counts paired sessions", () => {
  const state=fresh();state.projects=[{id:"p",name:"Real focus",description:"",color:"sage",milestones:[]}];state.sessions=["one","two"].map(id=>({id,date:"2026-10-28",startedAt:"2026-10-28T09:00:00Z",durationSeconds:120,projectId:"p",note:""}));state.activities=[{...activity("session-one","2026-10-28"),minutes:2,kind:"session",source:"timer"}];
  const result=summary(state);assert.equal(result.recent.length,2);assert.equal(result.project?.minutes,4);assert.equal(result.project?.days,1);
});
it("keeps an empty week empty", () => {const result=summary(fresh());assert.equal(result.activeDays,0);assert.equal(result.checkInDays,0);assert.equal(result.project,undefined);});
it("filters weekly activities and project insights by area while retaining shared reflections", () => {
 const state=fresh();state.projects=[{id:"work",name:"Work project",area:"do",description:"",color:"sage",milestones:[]},{id:"life",name:"Life project",area:"be",description:"",color:"sage",milestones:[]}];
 state.activities=[activity("do","2026-10-28","work"),{...activity("be","2026-10-27","life"),area:"be",category:"Reading",minutes:30}];
 state.checkIns=[{id:"journal",date:"2026-10-28",mood:6,movedForward:"",reflection:{id:"reflection",date:"2026-10-28",text:"Shared reflection"}}];
 const work=weeklySummary(state,"2026-10-22","2026-10-28","do"),life=weeklySummary(state,"2026-10-22","2026-10-28","be");
 assert.deepEqual(work.recent.map(a=>a.id),["do"]);assert.equal(work.project?.project.id,"work");assert.equal(work.project?.minutes,10);
 assert.deepEqual(life.recent.map(a=>a.id),["be"]);assert.equal(life.project?.project.id,"life");assert.equal(life.project?.minutes,30);
 assert.equal(work.checkInDays,1);assert.equal(life.checkInDays,1);
});
it("uses a legacy session's project area and leaves an area with no history empty", () => {
 const state=fresh();state.projects=[{id:"life",name:"Reading",area:"be",description:"",color:"sage",milestones:[]}];
 state.sessions=[{id:"legacy",projectId:"life",date:"2026-10-28",startedAt:"2026-10-28T09:00:00Z",durationSeconds:120,note:""}];
 assert.equal(weeklySummary(state,"2026-10-22","2026-10-28","be").recent.length,1);
 const result=weeklySummary(state,"2026-10-22","2026-10-28","do");assert.equal(result.recent.length,0);assert.equal(result.activeDays,0);assert.equal(result.project,undefined);
});

// Weekly insights use calendar weeks and never analyze journal data.
import { buildWeeklyReport, comparisonText, mondayOf, shiftDate } from "../src/lib/prototype/weekly-report";
it("compares a partial calendar week with matching days, excluding future records", () => {
 const state=fresh(); state.activities=[activity("m","2026-11-30"),activity("t","2026-12-01"),activity("future","2026-12-02"),activity("pm","2026-11-23"),activity("pt","2026-11-24"),activity("later","2026-11-25")];
 const r=buildWeeklyReport(state,"2026-12-01");
 assert.equal(r.start,"2026-11-30");assert.equal(r.end,"2026-12-01");assert.equal(r.weekEnd,"2026-12-06");assert.equal(r.previousEnd,"2026-11-24");assert.equal(r.current.records,2);assert.equal(r.previous.records,2);assert.equal(r.days.filter(d=>d.future).length,5);
});
it("compares complete historical weeks and clamps navigation to available dates",()=>{
 const state=fresh();state.activities=[activity("old","2026-10-26"),activity("end","2026-11-01"),activity("now","2026-12-01")];
 const r=buildWeeklyReport(state,"2026-12-01","2026-10-29");assert.equal(r.start,"2026-10-26");assert.equal(r.end,"2026-11-01");assert.equal(r.current.records,2);assert(!r.canPrevious);assert(r.canNext);assert(!r.isCurrent);
 assert.equal(buildWeeklyReport(state,"2026-12-01","2025-01-01").start,"2026-10-26");assert.equal(buildWeeklyReport(state,"2026-12-01","2027-01-01").start,"2026-11-30");
});
it("handles Monday, Sunday, year transitions, leap day, and DST calendar dates",()=>{
 assert.equal(mondayOf("2026-12-01"),"2026-11-30");assert.equal(mondayOf("2026-11-30"),"2026-11-30");assert.equal(mondayOf("2026-12-06"),"2026-11-30");assert.equal(mondayOf("2027-01-01"),"2026-12-28");
 assert.equal(shiftDate("2024-02-28",1),"2024-02-29");assert.equal(shiftDate("2026-03-29",1),"2026-03-30");assert.equal(shiftDate("2026-10-25",-1),"2026-10-24");
 const r=buildWeeklyReport(fresh(),"2026-12-06");assert.equal(r.end,"2026-12-06");assert.equal(r.previousEnd,"2026-11-29");assert(!r.canNext);
});
it("counts sessions once and distinguishes focus time from manually logged time",()=>{
 const state=fresh();state.activities=[{...activity("session-one","2026-12-01"),kind:"session",minutes:2},{...activity("walk","2026-12-01"),area:"be",minutes:30}];
 state.sessions=["one","two"].map(id=>({id,date:"2026-12-01",startedAt:"2026-12-01T09:00:00Z",durationSeconds:120,note:""}));
 const r=buildWeeklyReport(state,"2026-12-01");assert.equal(r.current.sessions,2);assert.equal(r.current.focusMinutes,4);assert.equal(r.current.minutes,34);assert.equal(r.current.records,3);
 assert.equal(buildWeeklyReport(state,"2026-12-01",undefined,"do").current.minutes,4);assert.equal(buildWeeklyReport(state,"2026-12-01",undefined,"be").current.minutes,30);
});
it("excludes journal activity, samples, and even access to check-in data",()=>{
 const state=fresh();state.activities=[{...activity("sample","2026-12-01"),source:"sample"},{...activity("reflection","2026-12-01"),kind:"reflection"}];
 Object.defineProperty(state,"checkIns",{get(){throw new Error("Journal must not be read");}});
 const r=buildWeeklyReport(state,"2026-12-01");assert.equal(r.current.records,0);assert.equal(r.current.activeDays,0);assert.equal(r.observations.length,0);assert.equal(r.headline.id,"empty");
});
it("counts dated task events without inventing dates from task status",()=>{
 const state=fresh();state.tasks=[{id:"a",title:"Legacy done",area:"do",category:"Work",completed:true},{id:"b",title:"Reopened",area:"do",category:"Work",completed:false}];state.activities=[{...activity("task-b","2026-12-01"),kind:"task",minutes:0}];
 const r=buildWeeklyReport(state,"2026-12-01");assert.equal(r.current.tasks,1);assert.equal(r.current.minutes,0);assert.equal(r.current.activeDays,1);
});
it("chooses explicit category growth, real project evidence, and concise observations",()=>{
 const state=fresh();state.projects=[{id:"p",name:"Learn React",description:"",color:"sage",milestones:[]}];state.activities=[{...activity("create","2026-12-01"),category:"Create",minutes:90},{...activity("before","2026-11-24"),category:"Create",minutes:30},activity("project","2026-12-01","p")];
 const r=buildWeeklyReport(state,"2026-12-01");assert.equal(r.headline.title,"You made more room for creating.");assert.match(r.headline.body,/1h more/);assert.equal(r.observations[1].projectId,"p");assert.equal(r.observations.length,3);
 state.activities[0].category="Work";assert(!buildWeeklyReport(state,"2026-12-01").headline.title.includes("creating"));
});
it("handles zero baselines and decreases without percentages or judgments",()=>{
 assert.equal(comparisonText(10,0,"tasks"),"No tasks recorded in the comparison period");assert.equal(comparisonText(0,0,"tasks"),"No records in either period");assert.equal(comparisonText(1,3,"tasks"),"2 tasks less than the previous period");assert(!comparisonText(10,1,"tasks").includes("%"));
 const state=fresh();state.activities=[activity("before","2026-11-24")];const r=buildWeeklyReport(state,"2026-12-01");assert.equal(r.headline.id,"empty");assert.equal(r.previous.records,1);
});
it("recalculates historical reports after edits and deletion",()=>{
 const state=fresh();state.activities=[activity("old","2026-11-23"),activity("keep-range","2026-11-16")];assert.equal(buildWeeklyReport(state,"2026-12-01","2026-11-23").current.minutes,10);
 state.activities[0].minutes=45;assert.equal(buildWeeklyReport(state,"2026-12-01","2026-11-23").current.minutes,45);state.activities.shift();assert.equal(buildWeeklyReport(state,"2026-12-01","2026-11-23").current.minutes,0);
});
it("does not resurrect seeded demo history through generated sessions",()=>{
 const state=fresh();state.activities=[{...activity("seed","2026-12-01"),kind:"session",source:"sample"}];state.sessions=[{id:"history-seed",date:"2026-12-01",startedAt:"2026-12-01T09:00:00Z",durationSeconds:600,note:""}];assert.equal(buildWeeklyReport(state,"2026-12-01").current.records,0);
});
