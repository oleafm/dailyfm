# daily.fm · A little, every day.

An interactive, mobile-first concept for seeing evidence of a life in progress. **Do** is for meaningful output. **Be** is for real-life experiences. The interface uses a monochrome visual system with a single muted blue accent, bold sans-serif type, original geometric illustrations, a contribution grid, intentional time, and personal memories.

## Run it

Use the existing checkout at `/workspace/dailyfm`. Each cloud task is already isolated; a new Git worktree is unnecessary unless explicitly requested.

```sh
npm ci --cache /workspace/.npm
npm run dev -- --hostname 0.0.0.0 --port 3000
```

For a production server, stop the development server first. Next.js uses the same `.next` output directory for development and builds.

```sh
npm run build
npm run start -- --hostname 0.0.0.0 --port 3000
```

Validate types with `npx tsc --noEmit`. For real accounts and persistent time logs, follow [Database setup](docs/DATABASE_SETUP.md). Without Supabase configuration the app runs in clearly labeled browser-only demo mode. No external fonts are required.

## Explore

- **Today:** tap a grid square to open a daily summary; change the date range; inspect streaks and the momentum explanation.
- **Do / Be:** switch between work intentions and life activities. Add and complete tasks. Log a walk with duration and distance, or another activity in Move, Learn, Create, Explore, People, Reflect, or Rest.
- **Focus:** start, pause, resume, and finish a Stopwatch, Countdown, or Pomodoro session. Task and project start buttons open the same timer card used on Today, letting you choose a mode before starting. Each project remembers its own last selection and settings in this browser, separately from Today; projects without a saved selection start with Stopwatch. Standalone tasks remember their own selection. Finish the existing session before starting another; paused sessions can still resume directly. Save a “What changed?” note. The running timer survives reloads and is accessible from other screens. Run `npm run test:timer-preferences` for preference checks.
- **Projects:** see focused time, sessions, active days, and completed tasks. Create a project; add or complete your own milestones.
- **Check-in:** record mood, what moved forward, and what is on your mind. Revisit and edit the same day's entry.
- **Memories:** create Explore / Build / Stretch invitations, add an experience with a note, record whether you would do it again, and browse the archive. Photo uploads and photo displays are deferred until after MVP.
- **Weekly insights:** review Monday–Sunday weeks across All / Do / Be. See logged time, focus sessions, completed tasks, active days, and friendly category/project highlights. The current week compares matching days of the previous week; earlier weeks compare complete weeks. Today includes a linked highlight below the activity chart. Insights are computed from real logged activity, exclude sample history and journal data, and use no AI or email service. Run `npm run test:weekly` for reporting checks. Historical reports reflect edits and deletions; they are not stored snapshots.

## Account data and demo data

Supabase-backed accounts start empty and save tasks, projects, completed sessions, activities, check-ins, and memories privately to owner-scoped PostgreSQL records. Apply both ordered migrations before running this version. Saving happens automatically; failed writes show a retry banner. Pending changes are backed up per account in the browser; revision checks prevent another device from silently overwriting them. A running timer is device-local; completed sessions synchronize. See [Database setup and recovery](docs/DATABASE_SETUP.md).

Without database configuration, deterministic sample history and edits stay under the `timerfm-prototype-v1` browser key. Demo data is never imported into a real account automatically. Sample artwork lives in `public/memories`.

Streaks count consecutive days with recorded activity. Momentum is a transparent prototype heuristic: up to 55 points for active days in the last 14 days, plus up to 45 points for activity frequency. It is not a productivity or well-being score.

## Validation

The prototype was checked in Chromium for task creation and completion; Do / Be switching; dog-walk logging; check-in editing; timer pause/resume, reload recovery and session saving; project milestones; note-based memories and challenge completion; memory detail views; custom invitations; and local persistence. All four main views were checked for horizontal overflow at 360, 390, 768, 1024, and 1440 px. The production build and TypeScript check are the final implementation checks.

## Reflect

Guided daily journaling with mood and energy, reflection prompts, editable history, and date filters. Uses existing private check-in storage. See [Reflect design and future weekly AI concept](docs/REFLECT.md); AI is not enabled. Run `npm run test:journal` for journal behavior checks.

## Task pages

Open a task’s name to see its description, progress notes, total focused time, and session history. Completing a task automatically saves its active session. See [task behavior and storage](docs/TASKS.md). Run `npm run test:tasks` for lifecycle and time-accounting checks.

## Activity history

“Your days” supports recent 16, 26, and 52-week ranges. Accounts older than one year also get a calendar-year filter based on their Supabase registration date. Selecting a year includes all its dates, including leap day; selecting a week range returns to recent history. The calendar frame stays the same size across filters at a given screen width, with square cells sized to fit. Project and Category filters intersect with the home Do/Be area; choices are scoped to that area and selections clear when the area changes. Completed projects remain selectable for historical activity. Chart squares, day details, and momentum use the same filters. Day counts follow the displayed period; streak and momentum metrics continue to describe current consistency. Run `npm run test:activity` for date, registration-age, sizing, and area/project/category filtering checks.

## Styling

The UI uses Tailwind CSS 3 utilities while preserving the daily.fm design. Theme colors, the panel radius, and the font alias are configured in `tailwind.config.ts` and backed by the existing CSS variables. Cards, buttons, headings and form containers use utilities directly in React. `src/app/globals.css` composes utilities with `@apply` for component descendants, responsive overrides, focus/hover states, and complex controls. Semantic class names remain as styling and interaction hooks. Custom keyframes, animation transforms, asset URLs and dynamic CSS variables remain CSS.

Keep existing breakpoints and reduced-motion behavior when changing styles. Use an explicit length hint for variable font sizes, such as `text-[length:var(--flip-size)]`, so Tailwind does not interpret them as colors. This styling migration adds no component library and changes no application behavior. The daily garden and bloom celebration remain paused.
