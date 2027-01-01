# Linux Lab

A pretend Linux desktop in the browser. Type real commands, watch the desktop react, and learn as you go.

Choose **All lessons** to browse the course, or close Lessons for free practice. **Try it yourself** runs an example without completing a task. Enter the command at the prompt to get credit. The command guide explains what you type and can be collapsed to make room for output.

```bash
pnpm install    # install dependencies, including locally served fonts
pnpm dev        # develop on http://localhost:3000
pnpm build      # production static export to out/
pnpm test       # check every example, then drive it in real Chrome (run the build first)
```

## Deploy

The live site is https://youssef-mhmd.github.io/linux-terminal/.

In the GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions**. After that, a push to `main` builds the static export and publishes it. The deploy workflow sets `PAGES_BASE_PATH` so assets load under `/linux-terminal`.

## Project structure

| Where | What |
| :-- | :-- |
| `lib/lessons.js` | Part 1: the lessons, their tasks, and how each task is checked |
| `lib/teach.js` | What each Part 1 lesson explains before its tasks, and its quick question |
| `lib/part2.js` | Part 2, for professionals. It opens when Part 1 is finished |
| `lib/docs.js`, `lib/docs2.js` | What each command does, its best use, and its options |
| `lib/shell.js`, `lib/parse.js` | The simulated Linux system and its scripting language |
| `lib/pro.js` | The Part 2 commands, and `web01`, the pretend server |
| `lib/term.js` | The terminal on screen: typing, history, pager |
| `lib/course.ts` | Course order, unlock rules, progress, and isolated lesson examples |
| `lib/os.ts` | Browser-only store coordinating windows, shell sessions, task checks, and local storage |
| `components/` | Desktop, window controls and apps. `Loader` keeps browser-only code out of server rendering |
| `app/globals.css`, `app/styles/` | Shared tokens and primitives, then desktop and app-specific styles |
| `tests/teach.mjs`, `tests/desktop.spec.ts` | Lesson checks and end-to-end desktop workflows |

The terminal owns its DOM so closing and reopening the window preserves the session. The command guide subscribes to input separately from desktop updates. Use `useOS()` for changes to the running computer, not for each keypress.
