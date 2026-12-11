export type SensitiveType =
  | "API_KEY"
  | "TOKEN"
  | "EMAIL"
  | "PHONE"
  | "FILE_PATH"
  | "CUSTOM";

export interface Detection {
  id: string;
  type: SensitiveType;
  value: string;
  start: number;
  end: number;
}

interface Candidate extends Omit<Detection, "id"> {}

const PRIORITY: Record<SensitiveType, number> = {
  CUSTOM: 0,
  API_KEY: 1,
  TOKEN: 2,
  EMAIL: 3,
  FILE_PATH: 4,
  PHONE: 5,
};

const PATTERNS: Array<{ type: SensitiveType; expression: RegExp; group?: number }> = [
  {
    type: "API_KEY",
    expression:
      /\b(?:sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{20,}|(?:sk|pk)_(?:live|test)_[A-Za-z0-9]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|glpat-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|xox[baprs]-[A-Za-z0-9-]{20,})\b/g,
  },
  {
    type: "TOKEN",
    expression: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
  },
  {
    type: "TOKEN",
    expression:
      /\bBearer\s+([A-Za-z0-9._~+/-]{20,}={0,})/gi,
    group: 1,
  },
  {
    type: "TOKEN",
    expression:
      /\b(?:api[_ -]?key|access[_ -]?token|refresh[_ -]?token|client[_ -]?secret)\s*[:=]\s*["']?([A-Za-z0-9._~+/-]{20,}={0,})/gi,
    group: 1,
  },
  {
    type: "EMAIL",
    expression:
      /\b[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+\b/gi,
  },
  {
    type: "FILE_PATH",
    expression:
      /\b[A-Za-z]:\\(?:[^\\/\r\n:*?"<>|]+\\)*[A-Za-z0-9 _.-]+?\.[A-Za-z0-9]{1,10}(?=$|[\s.,;:!?)}\]])/g,
  },
  {
    type: "FILE_PATH",
    expression:
      /\b[A-Za-z]:\\(?:[^\\/\r\n:*?"<>|]+\\)*[A-Za-z0-9_.-]+(?=$|[\s.,;:!?)}\]])/g,
  },
  {
    type: "FILE_PATH",
    expression:
      /\\\\[A-Za-z0-9.$_-]+\\(?:[^\\/\r\n:*?"<>|]+\\)*[A-Za-z0-9 _.-]+?\.[A-Za-z0-9]{1,10}(?=$|[\s.,;:!?)}\]])/g,
  },
  {
    type: "FILE_PATH",
    expression:
      /(?<![\w/])\/(?:[A-Za-z0-9._ -]+\/)+[A-Za-z0-9 _.-]+?\.[A-Za-z0-9]{1,10}(?=$|[\s.,;:!?)}\]])/g,
  },
  {
    type: "FILE_PATH",
    expression:
      /(?<![\w/])\/(?:[A-Za-z0-9._ -]+\/)+[A-Za-z0-9_.-]+(?=$|[\s.,;:!?)}\]])/g,
  },
  {
    type: "PHONE",
    expression:
      /(?<![\w.])(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{3,4}(?!\w|\.\d)/g,
  },
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function collectCandidates(
  text: string,
  type: SensitiveType,
  expression: RegExp,
  group = 0,
): Candidate[] {
  const matcher = new RegExp(expression.source, expression.flags.includes("g") ? expression.flags : `${expression.flags}g`);
  const candidates: Candidate[] = [];

  for (const match of text.matchAll(matcher)) {
    const value = match[group];
    if (!value) continue;
    const relativeStart = group === 0 ? 0 : match[0].indexOf(value);
    const start = (match.index ?? 0) + relativeStart;
    candidates.push({ type, value, start, end: start + value.length });
  }

  return candidates;
}

function resolveOverlaps(candidates: Candidate[]): Candidate[] {
  const unique = new Map<string, Candidate>();
  for (const candidate of candidates) {
    unique.set(`${candidate.type}:${candidate.start}:${candidate.end}`, candidate);
  }

  const preferred = [...unique.values()].sort(
    (a, b) =>
      PRIORITY[a.type] - PRIORITY[b.type] ||
      b.value.length - a.value.length ||
      a.start - b.start,
  );
  const accepted: Candidate[] = [];

  for (const candidate of preferred) {
    const overlaps = accepted.some(
      (item) => candidate.start < item.end && item.start < candidate.end,
    );
    if (!overlaps) accepted.push(candidate);
  }

  return accepted.sort((a, b) => a.start - b.start || a.end - b.end);
}

/** Finds likely sensitive values. Results are plain text offsets and are never logged. */
export function detectSensitiveData(text: string, customPhrases: string[] = []): Detection[] {
  const candidates = PATTERNS.flatMap(({ type, expression, group }) =>
    collectCandidates(text, type, expression, group),
  );

  for (const phrase of customPhrases) {
    if (!phrase) continue;
    candidates.push(...collectCandidates(text, "CUSTOM", new RegExp(escapeRegExp(phrase), "giu")));
  }

  return resolveOverlaps(candidates).map((candidate) => ({
    ...candidate,
    id: `${candidate.type}:${candidate.start}:${candidate.end}`,
  }));
}
