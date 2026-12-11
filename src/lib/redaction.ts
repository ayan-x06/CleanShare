import type { Detection, SensitiveType } from "./detection";

export interface RedactionResult {
  text: string;
  redactionCount: number;
  labels: string[];
}

function normalizedValue(type: SensitiveType, value: string): string {
  if (type === "EMAIL" || type === "CUSTOM") return value.toLocaleLowerCase();
  if (type === "PHONE") return value.replace(/\D/g, "");
  if (type === "FILE_PATH" && /^[A-Za-z]:\\/.test(value)) return value.toLocaleLowerCase();
  return value;
}

/** Replaces only explicitly selected detections and reuses labels for repeated values. */
export function redactText(
  source: string,
  detections: Detection[],
  selectedIds: ReadonlySet<string>,
): RedactionResult {
  const selected = detections
    .filter((detection) => selectedIds.has(detection.id))
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const labelsByValue = new Map<string, string>();
  const nextNumber: Partial<Record<SensitiveType, number>> = {};
  const edits = selected.map((detection) => {
    const key = `${detection.type}:${normalizedValue(detection.type, detection.value)}`;
    let label = labelsByValue.get(key);
    if (!label) {
      nextNumber[detection.type] = (nextNumber[detection.type] ?? 0) + 1;
      label = `${detection.type}_${nextNumber[detection.type]}`;
      labelsByValue.set(key, label);
    }
    return { ...detection, label };
  });

  let output = "";
  let cursor = 0;
  for (const edit of edits) {
    if (edit.start < cursor) continue;
    output += source.slice(cursor, edit.start);
    output += `[${edit.label}]`;
    cursor = edit.end;
  }
  output += source.slice(cursor);

  return {
    text: output,
    redactionCount: edits.length,
    labels: [...new Set(edits.map((edit) => edit.label))],
  };
}
