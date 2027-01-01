import { CHAPTERS, type Lesson } from './lessons';
import { PART2 } from './part2';
import { Shell } from './shell';
import { TEACH, type Question, type Step } from './teach';

export const syllabus = [
  { part: 1, title: 'Everyday Linux', chapters: CHAPTERS },
  { part: 2, title: 'Professional Linux', chapters: PART2 },
] as const;

type Part = (typeof syllabus)[number]['part'];
export type Taught = Lesson & {
  chapter: string;
  part: Part;
  steps: Step[];
  quiz: Question;
};

const lessons: Taught[] = syllabus.flatMap(({ part, chapters }) =>
  chapters.flatMap(([chapter, items]) =>
    items.map((item) => ({ ...TEACH[item.id], ...item, chapter, part })),
  ),
);

export const PARTS = {
  1: lessons.filter((l) => l.part === 1),
  2: lessons.filter((l) => l.part === 2),
};

// Progress and navigation are independent of the desktop and its storage.
export class Course {
  readonly done: Set<string>;

  constructor(saved: unknown) {
    this.done = new Set(Array.isArray(saved) ? saved : []);
  }

  count(part: Part) {
    return PARTS[part].filter((l) => this.done.has(l.id)).length;
  }

  get unlocked() {
    return this.count(1) === PARTS[1].length;
  }

  get available() {
    return this.unlocked ? lessons : PARTS[1];
  }

  resume() {
    return this.available.find((l) => !this.done.has(l.id)) ?? lessons[0];
  }

  select(id: string) {
    return this.available.find((l) => l.id === id) ?? this.resume();
  }

  navigation(current: Taught) {
    const available = this.available;
    const index = available.indexOf(current);
    // At the locked boundary, go back to any skipped lessons.
    const next =
      available[index + 1] ??
      (!this.unlocked ? available.find((l) => l !== current && !this.done.has(l.id)) : undefined);
    return { previous: available[index - 1], next, opensPart: current.part === 1 && next?.part === 2 };
  }
}

// Render examples in an isolated shell, never in the learner's session.
export async function sample(lines: string, setup?: Lesson['setup']) {
  const sh = new Shell({
    write() {},
    ask: async () => null,
    sleep: async () => {},
    page: async () => {},
    clear() {},
    exit() {},
  });
  setup?.(sh);
  let out = '';
  for (const line of lines.split('\n')) {
    out += `$ ${line}\n${(await sh.run(line)).text}`;
  }
  return out.trimEnd();
}
