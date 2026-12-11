import type { TranscriptFormat } from "./importers";

export function downloadTranscript(text: string, originalName: string, format: TranscriptFormat): void {
  const baseName = originalName.replace(/\.[^.]+$/, "") || "transcript";
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${baseName}.clean.${format}`;
  link.style.display = "none";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
