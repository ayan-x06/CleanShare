export const MAX_FILE_BYTES = 2 * 1024 * 1024;

export type TranscriptFormat = "txt" | "md";

export interface ImportedTranscript {
  fileName: string;
  size: number;
  format: TranscriptFormat;
  text: string;
}

/** Import boundary for plain-text transcript formats; new formats can be added here later. */
export async function importTranscript(file: File): Promise<ImportedTranscript> {
  const extension = file.name.split(".").pop()?.toLocaleLowerCase();
  if (extension !== "txt" && extension !== "md") {
    throw new Error("That file type isn’t supported. Choose a .txt or .md transcript.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("This file is larger than 2 MB. Choose a smaller transcript.");
  }

  try {
    return {
      fileName: file.name,
      size: file.size,
      format: extension,
      text: await file.text(),
    };
  } catch {
    throw new Error("We couldn’t read this file. Try another .txt or .md file.");
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
