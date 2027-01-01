export type FsNode = { t: 'd' | 'f' | 'l'; big?: number; g?: string; c: Record<string, FsNode>; d: string; m: number; o: string; mt: number };
export type Proc = { pid: number; u: string; cpu: number; mem: number; c: string };
export type Part = { raw: string; kind: 'cmd' | 'flag' | 'arg' | 'op' | 'unk'; name?: string; text: string };
export type RunEvent = { line: string; text: string; code: number; sh: Shell; cmds: { name: string; args: string[]; fl: Set<string>; code: number }[]; interrupted?: boolean; stopped?: boolean; recalled?: boolean; saved?: string };
export class Shell {
  host: string; back: unknown[]; fs: FsNode; cwd: string; procs: Proc[]; hist: string[]; alias: Record<string, string>; pid: number;
  constructor(io: unknown, saved?: unknown);
  reset(): void; save(): unknown; get(path: string, raw?: boolean): FsNode | null; on<T>(host: string, f: () => T): T; abs(path: string): string;
  can(n: FsNode, bit: number, root?: boolean): boolean;
  write(path: string, data: string, append?: boolean, root?: boolean): void;
  run(line: string): Promise<RunEvent>;
}
export function explain(line: string, alias?: Record<string, string>): Part[];
export function stripAnsi(s: string): string;
export function mode(n: FsNode): string; export function human(n: number): string; export function size(s: string): number;
export const INT: unknown; export const STOP: unknown; export const CMDS: Record<string, unknown>;
