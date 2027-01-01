export type Step = [heading: string, text: string, example?: string, output?: string];
export type Question = [question: string, answers: string[], right: number, why: string];
export const TEACH: Record<string, { steps: Step[]; quiz: Question }>;
