"use client";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { useMemo, useState } from "react";
import { buildWeeklyReport, comparisonText, InsightScope, shiftDate } from "@/lib/prototype/weekly-report";
import { PrototypeState } from "@/lib/prototype/types";
import { duration, prettyDate } from "@/lib/prototype/seed";
import QuoteCard from "./QuoteCard";

const periodLabel = (from: string, to: string) => `${prettyDate(from, { month: "short", day: "numeric", year: "numeric" })} – ${prettyDate(to, { month: "short", day: "numeric", year: "numeric" })}`;

export function WeeklyPreview({ state, today, scope, onOpen }: { state: PrototypeState; today: string; scope: InsightScope; onOpen: () => void }) {
  const report = useMemo(() => buildWeeklyReport(state, today, today, scope), [state, today, scope]);
  return <section className="card min-w-0 rounded-panel border border-solid border-card bg-surface p-[26px] weekly-preview" aria-label="Your weekly highlight">
    <div><p className="eyebrow">YOUR WEEK SO FAR · {scope === "all" ? "DO + BE" : scope.toUpperCase()}</p>
      <h2>{report.headline.title}</h2><p className="muted text-[12px] text-[#808080] leading-[1.8]">{report.headline.body}</p>
      <small>{periodLabel(report.start, report.end)} · Independent of chart filters</small>
    </div>
    <button className="text-button inline-flex items-center justify-center gap-[9px] px-0 py-[5px] text-[11px] font-semibold leading-[1.5] text-[#333]" onClick={onOpen}>See your week <ArrowUpRight size={16} aria-hidden="true" /></button>
  </section>;
}

export default function WeeklyInsights({ state, today, scope, onProject }: { state: PrototypeState; today: string; scope: InsightScope; onProject: (id: string) => void }) {
  const [selectedWeek, setSelectedWeek] = useState(today);
  const report = useMemo(() => buildWeeklyReport(state, today, selectedWeek, scope), [state, today, selectedWeek, scope]);
  const max = Math.max(60, ...report.days.map(d => d.do + d.be));
  const metrics = [
    { label: "Logged time", value: duration(report.current.minutes), before: duration(report.previous.minutes), comparison: comparisonText(report.current.minutes, report.previous.minutes, "", true) },
    { label: "Focus sessions", value: report.current.sessions, before: report.previous.sessions, comparison: comparisonText(report.current.sessions, report.previous.sessions, "sessions") },
    { label: "Tasks completed", value: report.current.tasks, before: report.previous.tasks, comparison: comparisonText(report.current.tasks, report.previous.tasks, "tasks") },
    { label: "Active days", value: report.current.activeDays, before: report.previous.activeDays, comparison: comparisonText(report.current.activeDays, report.previous.activeDays, "days") },
  ];
  return <>
    <div className="page-intro weekly-intro"><p className="eyebrow">{report.isCurrent ? "WEEK SO FAR" : "COMPLETED WEEK"} · {scope === "all" ? "DO + BE" : scope.toUpperCase()}</p>
      <h1>A week, in perspective.</h1><p>Your recorded steps, seen together.</p>
    </div>
    <div className="weekly-navigation" aria-label="Choose a week">
      <button className="icon-button inline-flex items-center justify-center size-8 rounded-[50%] p-0 text-[#777]" aria-label="Previous week" disabled={!report.canPrevious} onClick={() => setSelectedWeek(shiftDate(report.start, -7))}><ArrowLeft size={18} /></button>
      <div aria-live="polite"><strong>{periodLabel(report.start, report.weekEnd)}</strong><span>{report.isCurrent ? `Through ${prettyDate(report.end, { weekday: "long", month: "short", day: "numeric" })}` : "Monday–Sunday"}</span></div>
      <button className="icon-button inline-flex items-center justify-center size-8 rounded-[50%] p-0 text-[#777]" aria-label="Next week" disabled={!report.canNext} onClick={() => setSelectedWeek(shiftDate(report.start, 7))}><ArrowRight size={18} /></button>
      <button className="text-button inline-flex items-center justify-center gap-[9px] px-0 py-[5px] text-[11px] font-semibold leading-[1.5] text-[#333]" disabled={report.isCurrent} onClick={() => setSelectedWeek(today)}>This week</button>
    </div>
    <section className="card min-w-0 rounded-panel border border-solid border-card bg-surface p-[26px] weekly-opening"><p className="eyebrow">A LITTLE PERSPECTIVE</p><h2>{report.headline.title}</h2><p>{report.headline.body}</p></section>
    <div className="weekly-comparison-label">Compared with {periodLabel(report.previousStart, report.previousEnd)}{report.isCurrent ? " · matching days last week" : " · previous week"}</div>
    <div className="weekly-metrics">{metrics.map(metric => <section className="card min-w-0 rounded-panel border border-solid border-card bg-surface p-[26px] weekly-metric" key={metric.label}><h2>{metric.label}</h2><strong>{metric.value}</strong><p>Previously {metric.before}</p><small>{metric.comparison}</small></section>)}</div>
    <div className="insights-top">
      <section className="card min-w-0 rounded-panel border border-solid border-card bg-surface p-[26px] weekly-chart"><h2>Time, intentionally spent.</h2><div className="weekly-total">{duration(report.current.minutes)}<span>total logged time · {duration(report.current.focusMinutes)} in focus sessions</span></div>
        <div className="week-bars">{report.days.map(d => <div className="week-bar-column" key={d.date}>
          <div className="bar-space"><div className="bar-stack" style={{ height: `${((d.do + d.be) / max) * 100}%` }} title={`${prettyDate(d.date)}: ${d.future ? "Not yet included" : `Do ${duration(d.do)} · Be ${duration(d.be)}`}`}><div className="bar-do" style={{ flex: d.do }} /><div className="bar-be" style={{ flex: d.be }} /></div></div>
          <span className={d.future ? "muted text-[12px] text-[#808080] leading-[1.8]" : ""}>{prettyDate(d.date, { weekday: "short" })}</span></div>)}</div>
        <div className="chart-legend">{scope !== "be" && <span><i className="bar-do" />Do · meaningful output</span>}{scope !== "do" && <span><i className="bar-be" />Be · a life well lived</span>}</div>
      </section>
      <section className="card min-w-0 rounded-panel border border-solid border-card bg-surface p-[26px] time-breakdown"><div className="section-heading flex items-center justify-between gap-3 mb-3"><div><p className="eyebrow">WHERE YOUR ATTENTION WENT</p><h2>Room for what matters.</h2></div></div>
        {report.categories.filter(c => c.minutes > 0).map(c => <div key={c.name}><span>{c.name}</span><strong>{duration(c.minutes)}</strong><i style={{ width: `${c.minutes / Math.max(1, report.categories[0]?.minutes || 1) * 100}%` }} /></div>)}
        {!report.current.minutes && <p className="muted text-[12px] text-[#808080] leading-[1.8]">No time logged in this period. Untimed activities still count toward your active days.</p>}
      </section>
    </div>
    {report.observations.length > 1 && <section aria-label="Weekly observations"><div className="section-heading flex items-center justify-between gap-3 mb-3 notes-heading"><div><p className="eyebrow">WORTH NOTICING</p><h2>A few things taking shape.</h2></div></div>
      <div className="insight-grid weekly-observations">{report.observations.slice(1).map((insight, i) => <article className="insight-card" key={insight.id}><span className="insight-number">{String(i + 2).padStart(2, "0")}</span><h2>{insight.title}</h2><p>{insight.body}</p>{insight.projectId && <button className="text-button inline-flex items-center justify-center gap-[9px] px-0 py-[5px] text-[11px] font-semibold leading-[1.5] text-[#333]" onClick={() => onProject(insight.projectId!)}>Open project <ArrowUpRight size={16} /></button>}</article>)}</div>
    </section>}
    <p className="weekly-data-note">Based on logged activities, focus sessions, and dated task completions. Missing records don’t mean missing progress. Reports reflect edits to your records; journal entries are not included.</p>
    <QuoteCard weekly />
  </>;
}
