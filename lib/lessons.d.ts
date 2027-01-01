import type { RunEvent, Shell } from './shell';
import type { Question, Step } from './teach';
export type Task = { say: string; sol: string; hint?: string; ok: (e: RunEvent) => unknown };
export type Lesson = { id: string; cmd: string; title: string; name?: string; docs?: string[]; what?: string; use?: string; ex?: string; firefox?: number; setup?: (sh: Shell) => void; steps?: Step[]; quiz?: Question; tasks: Task[] };
export const CHAPTERS: [string, Lesson[]][];
