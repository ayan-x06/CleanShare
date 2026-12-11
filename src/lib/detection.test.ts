import { describe, expect, it } from "vitest";
import { detectSensitiveData } from "./detection";
import { redactText } from "./redaction";

describe("sensitive detail detection", () => {
  it("finds common API keys, email, phone numbers, and local file paths", () => {
    const sample = [
      "Contact demo.person@example.test or call +1 (415) 555-2671.",
      "Key: sk-proj-AbCdEfGhIjKlMnOpQrStUvWxYz123456.",
      "Paths: C:\\Users\\demo\\notes\\draft.txt and /home/demo/private.txt",
    ].join(" ");

    const matches = detectSensitiveData(sample);
    expect(matches.map((item) => item.type)).toEqual([
      "EMAIL",
      "PHONE",
      "API_KEY",
      "FILE_PATH",
      "FILE_PATH",
    ]);
    expect(matches.filter((item) => item.type === "FILE_PATH").map((item) => item.value)).toEqual([
      "C:\\Users\\demo\\notes\\draft.txt",
      "/home/demo/private.txt",
    ]);
  });

  it("resolves overlapping matches in favor of the more specific custom phrase", () => {
    const matches = detectSensitiveData("Write to hidden@example.test now", ["hidden@example.test"]);
    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({ type: "CUSTOM", value: "hidden@example.test" });
  });

  it("uses the same replacement label for repeated values and stable numbered labels", () => {
    const source = "demo@example.test, other@example.test, demo@example.test";
    const matches = detectSensitiveData(source);
    const result = redactText(source, matches, new Set(matches.map((item) => item.id)));

    expect(result.text).toBe("[EMAIL_1], [EMAIL_2], [EMAIL_1]");
    expect(result.redactionCount).toBe(3);
    expect(result.labels).toEqual(["EMAIL_1", "EMAIL_2"]);
  });

  it("treats HTML-like transcript text as literal text", () => {
    const hostileLookingText = '<img src=x onerror="alert(1)"> keep this literally';
    const matches = detectSensitiveData(hostileLookingText);
    const result = redactText(hostileLookingText, matches, new Set());

    expect(result.text).toBe(hostileLookingText);
    expect(result.text).toContain('<img src=x onerror="alert(1)">');
  });
});
