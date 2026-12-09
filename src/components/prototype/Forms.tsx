"use client";
import { useState } from "react";
import AreaToggle from "./AreaToggle";
import { isValidDueDate } from "@/lib/prototype/task-dates";
import { ArrowRight, Check } from "lucide-react";
import {
  Activity,
  Area,
  Challenge,
  ChallengeCompletion,
  Project,
  Task,
} from "@/lib/prototype/types";
import { relativeDay } from "@/lib/prototype/seed";
import { projectArea, activeProjectsInArea, projectCategories } from "@/lib/prototype/projects";
export const uid = () => crypto.randomUUID();
const categories = [
  "Move",
  "Learn",
  "Reading",
  "Create",
  "Explore",
  "People",
  "Reflect",
  "Rest",
];
export function TaskForm({
  area: initialArea,
  projects,
  initialProject,
  onSave,
}: {
  area: Area;
  projects: Project[];
  initialProject?: string | null;
  onSave: (task: Task) => void;
}) {
  const initial = projects.find((project) => project.id === initialProject);
  const [area, setArea] = useState<Area>(initial ? projectArea(initial) : initialArea),
    [projectId, setProjectId] = useState(initialProject || "");
  return (
    <form
      className="form flex flex-col gap-[22px]"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const dueDate = String(f.get("dueDate") || "");
        if (dueDate && !isValidDueDate(dueDate)) return;
        onSave({
          id: uid(),
          dueDate: dueDate || undefined,
          title: String(f.get("title")).trim(),
          area,
          projectId: projectId || undefined,
          category:
            area === "be"
              ? String(f.get("category"))
              : projects.find((p) => p.id === projectId)?.name || "Personal",
          completed: false,
          status: "todo",
          description: String(f.get("description") || "").trim(),
          notes: [],
        });
      }}
    >
      <p className="muted text-[12px] text-[#808080] leading-[1.8]">
        Something small enough to begin. You can make time for it later.
      </p>
      <label>
        What would you like to do?
        <input
          name="title"
          required
          maxLength={100}
          placeholder="Give the case study a clearer story"
        />
      </label>
      <label>Due date <span className="optional">optional</span><input type="date" name="dueDate" min="1000-01-01" max="9999-12-31" /></label>
      <label>Description <span className="optional">optional</span>
        <textarea name="description" rows={3} maxLength={6000} placeholder="What does this task involve? What will done look like?" />
      </label>
      <label>
        A little output, or a little experience?
        <select
          value={area}
          onChange={(e) => {
            setArea(e.target.value as Area);
            setProjectId("");
          }}
        >
          <option value="do">Do · move something forward</option>
          <option value="be">Be · make room for life</option>
        </select>
      </label>
      <label>Project <span className="optional">optional</span>
        <select aria-label="Project" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
          <option value="">Just for me</option>
          {activeProjectsInArea(projects,area).filter(project => projectArea(project) === "do").map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
      </label>
      {area === "be" && <label>Category<select name="category">{categories.map((category) => <option key={category}>{category}</option>)}</select></label>}
      <button className="primary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-ink text-white px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold" type="submit">
        Make a little plan <ArrowRight size={16} />
      </button>
    </form>
  );
}
export function ActivityForm({
  area,
  initialCategory,
  projects,
  onSave,
}: {
  area: Area;
  initialCategory?: string;
  projects: Project[];
  onSave: (activity: Activity) => void;
}) {
  const [category, setCategory] = useState(
    initialCategory || (area === "be" ? "Move" : "Portfolio"),
  );
  return (
    <form
      className="form flex flex-col gap-[22px]"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const project = area === "do" ? activeProjectsInArea(projects, area).find((project) => project.name === category) : undefined;
        onSave({
          id: uid(),
          area,
          kind: "activity",
          category,
          title: String(f.get("title")).trim(),
          date: String(f.get("date")),
          minutes: Number(f.get("minutes")),
          distanceKm: f.get("distance") ? Number(f.get("distance")) : undefined,
          note: String(f.get("note")).trim(),
          projectId: project?.id,
          source: "manual",
        });
      }}
    >
      <label>
        What did you make time for?
        <input
          name="title"
          required
          maxLength={100}
          placeholder={
            category === "Move"
              ? "A long walk with Milo"
              : "A little something that mattered"
          }
        />
      </label>
      <label>
        Category
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {(area === "be"
            ? categories
            : [...activeProjectsInArea(projects, area).map((p) => p.name), "Learning", "Personal"]
          ).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div className="form-row">
        <label>
          Minutes
          <input
            name="minutes"
            type="number"
            min="1"
            max="1440"
            required
            defaultValue="30"
          />
        </label>
        <label>
          Date
          <input
            name="date"
            type="date"
            required
            max={relativeDay(0)}
            defaultValue={relativeDay(0)}
          />
        </label>
      </div>
      {category === "Move" && (
        <label>
          Distance, km{" "}
          <span className="optional">optional · entered manually</span>
          <input
            name="distance"
            type="number"
            min="0"
            max="500"
            step="0.1"
            placeholder="2.8"
          />
        </label>
      )}
      <label>
        A detail to remember <span className="optional">optional</span>
        <textarea
          name="note"
          rows={2}
          maxLength={600}
          placeholder="Took the long way home."
        />
      </label>
      <button className="primary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-ink text-white px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold" type="submit">
        Log an activity <ArrowRight size={16} />
      </button>
    </form>
  );
}
export function ProjectForm({
  onSave,
  initialArea = "do",
}: {
  initialArea?: Area;
  onSave: (project: Project) => void;
}) {
  const [area, setArea] = useState<Area>(initialArea);
  const [category, setCategory] = useState(projectCategories(initialArea)[0]);
  return (
    <form
      className="form flex flex-col gap-[22px]"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSave({
          id: uid(),
          name: String(f.get("name")).trim(),
          area, category,
          description: String(f.get("description")).trim(),
          color: "sage",
          milestones: [],
        });
      }}
    >
      <p className="muted text-[12px] text-[#808080] leading-[1.8]">
        A place for something you want to bring into the world.
      </p>
      <div className="modal-area-field"><span>Area</span><AreaToggle label="Project area" value={area} onChange={next => { setArea(next); setCategory(projectCategories(next)[0]); }} /></div>
      <label>Category<select aria-label="Project category" value={category} onChange={e => setCategory(e.target.value)}>{projectCategories(area).map(value => <option key={value}>{value}</option>)}</select></label>
      <label>
        Project name
        <input
          name="name"
          required
          maxLength={70}
          placeholder="A small, good idea"
        />
      </label>
      <label>
        What is it about?
        <textarea
          name="description"
          maxLength={200}
          rows={3}
          placeholder="It doesn’t need a perfect plan."
        />
      </label>
      <button className="primary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-ink text-white px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold">
        Create a space <ArrowRight size={16} />
      </button>
    </form>
  );
}
export function ChallengeForm({
  onSave,
}: {
  onSave: (challenge: Challenge) => void;
}) {
  return (
    <form
      className="form flex flex-col gap-[22px]"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSave({
          id: uid(),
          title: String(f.get("title")).trim(),
          description: String(f.get("description")).trim(),
          category: f.get("category") as Challenge["category"],
          target: Number(f.get("target")),
          month: relativeDay(0).slice(0, 7),
        });
      }}
    >
      <label>
        A little invitation
        <input
          name="title"
          required
          maxLength={100}
          placeholder="Try something with your hands"
        />
      </label>
      <label>
        Category
        <select name="category">
          <option>Explore</option>
          <option>Build</option>
          <option>Stretch</option>
        </select>
      </label>
      <label>
        What would make it meaningful?
        <textarea
          name="description"
          rows={2}
          maxLength={300}
          placeholder="Something outside my usual routine."
        />
      </label>
      <label>
        How many experiences?
        <input
          type="number"
          name="target"
          min="1"
          max="31"
          required
          defaultValue="3"
        />
      </label>
      <button className="primary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-ink text-white px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold">
        Set an intention <ArrowRight size={16} />
      </button>
    </form>
  );
}
export function CompletionForm({
  challenge,
  onSave,
}: {
  challenge: Challenge;
  onSave: (completion: ChallengeCompletion) => void;
}) {
  return (
    <form
      className="form flex flex-col gap-[22px]"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSave({
          id: uid(),
          challengeId: challenge.id,
          title: String(f.get("title")).trim(),
          photo: "",
          photoIsSample: false,
          note: String(f.get("note")).trim(),
          date: String(f.get("date")),
          location: String(f.get("location")).trim(),
          again: f.get("again") as ChallengeCompletion["again"],
        });
      }}
    >
      <p className="muted text-[12px] text-[#808080] leading-[1.8]">{challenge.title} Keep a note of the experience.</p>
      <label>
        Give this memory a name
        <input
          required
          name="title"
          maxLength={100}
          placeholder="My first climbing session"
        />
      </label>
      <label>
        A small note
        <textarea
          name="note"
          required
          rows={2}
          maxLength={600}
          placeholder="Terrible technique. Surprisingly fun."
        />
      </label>
      <div className="form-row">
        <label>
          When
          <input
            type="date"
            name="date"
            required
            min={`${challenge.month}-01`}
            max={relativeDay(0)}
            defaultValue={relativeDay(0)}
          />
        </label>
        <label>
          Where <span className="optional">optional</span>
          <input name="location" maxLength={100} placeholder="Somewhere new" />
        </label>
      </div>
      <label>
        Would you do this again?
        <select name="again">
          <option>Yes</option>
          <option>Maybe</option>
          <option>Absolutely not</option>
        </select>
      </label>
      <button className="primary-button inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-ink text-white px-[18px] py-[13px] min-h-[44px] text-[12px] leading-[1.5] font-semibold">
        Keep the memory <ArrowRight size={16} />
      </button>
    </form>
  );
}
