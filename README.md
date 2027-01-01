# Linux practice desktop

A pretend Linux desktop in the browser. Type real commands, watch the desktop react, and learn as you go.

```bash
npm run dev     # develop on http://localhost:3000
npm run build   # production build
npm test        # check every example, then drive it in real Chrome (run the build first)
```

| Where | What |
| :-- | :-- |
| `lib/lessons.js` | Part 1: the lessons, their tasks, and how each task is checked |
| `lib/teach.js` | What each Part 1 lesson explains before its tasks, and its quick question |
| `lib/part2.js` | Part 2, for professionals. It opens when Part 1 is finished |
| `lib/docs.js`, `lib/docs2.js` | What each command does, its best use, and its options |
| `lib/shell.js`, `lib/parse.js` | The simulated Linux system and its scripting language |
| `lib/pro.js` | The Part 2 commands, and `web01`, the pretend server |
| `lib/term.js` | The terminal on screen: typing, history, pager |
| `lib/os.ts` | Windows, lesson progress, and what connects them |
| `components/` | The desktop and its apps |
