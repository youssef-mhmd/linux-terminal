import type { RunEvent, Shell } from './shell';
export type TermOptions = { saved?: unknown; typing?: (line: string) => void; ran?: (e: RunEvent) => void; io?: { open?: (app: string, path: string, root?: boolean) => void; exit?: () => void; panic?: () => void; reboot?: () => void } };
export class Term {
  root: HTMLElement; scroller: HTMLElement; input: HTMLInputElement; shell: Shell; busy: boolean;
  pager?: { t: string; name: string } | null;
  constructor(opt?: TermOptions);
  make(saved?: unknown): Shell; use(sh: Shell, hello?: string): void;
  write(s: string): void; fill(line: string): void; submit(line: string): Promise<void>; closePage(): void; end(): void;
}
