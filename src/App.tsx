import githubAvatar from "./assets/github-avatar.jpg";
import { useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { detectSensitiveData, type Detection } from "./lib/detection";
import { downloadTranscript } from "./lib/download";
import { formatFileSize, importTranscript, type ImportedTranscript } from "./lib/importers";
import { redactText, type RedactionResult } from "./lib/redaction";

const TYPE_LABELS: Record<Detection["type"], string> = {
  API_KEY: "API key",
  TOKEN: "Token",
  EMAIL: "Email address",
  PHONE: "Phone number",
  FILE_PATH: "Local file path",
  CUSTOM: "Custom phrase",
};

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none">
        <path d="M16 3.5 27 8v7.2c0 6.6-4.5 11.4-11 13.3C9.5 26.6 5 21.8 5 15.2V8l11-4.5Z" />
        <path d="m11.8 15.8 2.8 2.8 5.8-6.1" />
      </svg>
    </span>
  );
}

function Step({ number, title, active, complete }: { number: string; title: string; active: boolean; complete: boolean }) {
  return (
    <div className={`step${active ? " is-active" : ""}${complete ? " is-complete" : ""}`} aria-current={active ? "step" : undefined}>
      <span className="step-number" aria-hidden="true">{complete ? "✓" : number}</span>
      <span>{title}</span>
    </div>
  );
}

function App() {
  const pickerRef = useRef<HTMLInputElement>(null);
  const [transcript, setTranscript] = useState<ImportedTranscript | null>(null);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [decisions, setDecisions] = useState<Record<string, boolean>>({});
  const [customPhrases, setCustomPhrases] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState("");
  const [customError, setCustomError] = useState("");
  const [error, setError] = useState("");
  const [isReading, setIsReading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [reviewComplete, setReviewComplete] = useState(false);
  const [preview, setPreview] = useState<RedactionResult | null>(null);

  const selectedIds = useMemo(
    () => new Set(Object.entries(decisions).filter(([, redact]) => redact).map(([id]) => id)),
    [decisions],
  );

  async function loadFile(file?: File) {
    if (!file) return;
    setError("");
    setCustomError("");
    setIsReading(true);
    try {
      const imported = await importTranscript(file);
      const found = detectSensitiveData(imported.text);
      setTranscript(imported);
      setDetections(found);
      setDecisions(Object.fromEntries(found.map((detection) => [detection.id, true])));
      setCustomPhrases([]);
      setCustomInput("");
      setPreview(null);
      setReviewComplete(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong while opening this file.");
    } finally {
      setIsReading(false);
      if (pickerRef.current) pickerRef.current.value = "";
    }
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    void loadFile(event.target.files?.[0]);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void loadFile(event.dataTransfer.files?.[0]);
  }

  function addCustomPhrase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!transcript) return;
    const phrase = customInput.trim();
    if (!phrase) {
      setCustomError("Type a phrase to search for.");
      return;
    }
    if (customPhrases.some((item) => item.toLocaleLowerCase() === phrase.toLocaleLowerCase())) {
      setCustomError("That phrase is already in your review list.");
      return;
    }

    const nextPhrases = [...customPhrases, phrase];
    const nextDetections = detectSensitiveData(transcript.text, nextPhrases);
    if (!nextDetections.some((item) => item.type === "CUSTOM" && item.value.toLocaleLowerCase() === phrase.toLocaleLowerCase())) {
      setCustomError("That phrase wasn’t found in this transcript.");
      return;
    }

    setCustomPhrases(nextPhrases);
    setDetections(nextDetections);
    setDecisions((current) => Object.fromEntries(nextDetections.map((item) => [item.id, current[item.id] ?? true])));
    setCustomInput("");
    setCustomError("");
    setReviewComplete(false);
    setPreview(null);
  }

  function toggleDetection(id: string) {
    setDecisions((current) => ({ ...current, [id]: !current[id] }));
    setReviewComplete(false);
    setPreview(null);
  }

  function buildPreview() {
    if (!transcript) return;
    setPreview(redactText(transcript.text, detections, selectedIds));
    setReviewComplete(true);
  }

  function clearAll() {
    setTranscript(null);
    setDetections([]);
    setDecisions({});
    setCustomPhrases([]);
    setCustomInput("");
    setCustomError("");
    setError("");
    setIsReading(false);
    setReviewComplete(false);
    setPreview(null);
    if (pickerRef.current) pickerRef.current.value = "";
  }

  const selectedCount = selectedIds.size;

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="CleanShare home">
          <BrandMark />
          <span>clean<span className="brand-accent">share</span></span>
        </a>
        <div className="privacy-chip"><span className="privacy-dot" /> Your file stays on this device</div>
      </header>

      <main id="top" className="page-wrap">
        <section className="intro" aria-labelledby="page-title">
          <div className="eyebrow"><span className="eyebrow-line" /> A little privacy, before you share</div>
          <h1 id="page-title">Share the useful bits.<br /><span>Keep the personal bits.</span></h1>
          <p>Clean up a chat transcript in a few thoughtful steps. Nothing leaves your browser.</p>
        </section>

        <nav className="stepper" aria-label="Transcript cleanup progress">
          <Step number="01" title="Add transcript" active={!transcript} complete={Boolean(transcript)} />
          <span className="step-connector" aria-hidden="true" />
          <Step number="02" title="Review details" active={Boolean(transcript) && !reviewComplete} complete={reviewComplete} />
          <span className="step-connector" aria-hidden="true" />
          <Step number="03" title="Preview & save" active={reviewComplete} complete={false} />
        </nav>

        <div className="workspace-grid">
          <section className="main-panel" aria-label="Transcript workspace">
            {!transcript ? (
              <div className="panel-card upload-card">
                <div className="card-heading">
                  <div>
                    <span className="section-kicker">STEP 01 · START HERE</span>
                    <h2>Bring in a transcript</h2>
                    <p>Choose a plain-text file to scan on this device.</p>
                  </div>
                  <span className="card-icon" aria-hidden="true">↗</span>
                </div>

                <div
                  className={`dropzone${dragging ? " is-dragging" : ""}`}
                  onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                >
                  <div className="upload-illustration" aria-hidden="true">
                    <svg viewBox="0 0 48 48" fill="none">
                      <path d="M13 7.5h14l9 9v24H13a4 4 0 0 1-4-4v-25a4 4 0 0 1 4-4Z" />
                      <path d="M27 8v10h9M17 27h15M17 33h11M23 22v-7m-3 3 3-3 3 3" />
                    </svg>
                  </div>
                  <h3>{isReading ? "Opening your file…" : "Drop your file here"}</h3>
                  <p>or choose it from your device</p>
                  <button className="button button-primary choose-button" type="button" onClick={() => pickerRef.current?.click()} disabled={isReading}>
                    <span aria-hidden="true">＋</span> Choose a file
                  </button>
                  <input
                    ref={pickerRef}
                    className="visually-hidden"
                    tabIndex={-1}
                    type="file"
                    accept=".txt,.md,text/plain,text/markdown"
                    aria-label="Choose a .txt or .md transcript"
                    onChange={onFileChange}
                  />
                  <div className="file-hint"><span>.TXT</span><span>.MD</span><i /> Up to 2 MB</div>
                </div>
                {error && <p className="inline-error" role="alert">{error}</p>}
                <div className="plain-text-note"><span aria-hidden="true">✳</span> We read this as plain text. Formatting is never run as code.</div>
              </div>
            ) : (
              <div className="panel-card review-card">
                <div className="loaded-file">
                  <div className="file-icon" aria-hidden="true">{transcript.format === "md" ? "MD" : "TXT"}</div>
                  <div className="file-copy">
                    <span className="section-kicker">YOUR TRANSCRIPT</span>
                    <h2 title={transcript.fileName}>{transcript.fileName}</h2>
                    <p>{formatFileSize(transcript.size)} <span className="tiny-divider">·</span> Read locally</p>
                  </div>
                  <button className="text-button clear-button" type="button" onClick={clearAll}>Clear &amp; start over <span aria-hidden="true">↗</span></button>
                </div>

                <div className="review-heading">
                  <div>
                    <span className="section-kicker">STEP 02 · YOUR CALL</span>
                    <h2>Take a look at these details</h2>
                    <p>Choose what to remove. Unchecked details stay in your copy.</p>
                  </div>
                  <span className="match-count">{detections.length} {detections.length === 1 ? "match" : "matches"}</span>
                </div>

                {detections.length > 0 ? (
                  <div className="detection-list" aria-label="Possible sensitive details">
                    {detections.map((detection, index) => {
                      const checked = decisions[detection.id] ?? true;
                      return (
                        <label className={`detection-row${checked ? " selected" : ""}`} key={detection.id}>
                          <input type="checkbox" checked={checked} onChange={() => toggleDetection(detection.id)} aria-label={`Redact ${TYPE_LABELS[detection.type]} match ${index + 1}`} />
                          <span className={`type-marker type-${detection.type.toLowerCase()}`} aria-hidden="true" />
                          <span className="detection-detail">
                            <span className="detection-type">{TYPE_LABELS[detection.type]}</span>
                            <code>{detection.value}</code>
                          </span>
                          <span className={`decision-label${checked ? " redact" : " keep"}`}>{checked ? "Redact" : "Keep"}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <div className="empty-detections">
                    <span aria-hidden="true">✓</span>
                    <div><strong>No pattern matches found</strong><p>You can still add a phrase below, just in case.</p></div>
                  </div>
                )}

                <form className="custom-form" onSubmit={addCustomPhrase}>
                  <label htmlFor="custom-phrase">Add something specific to this chat</label>
                  <div className="custom-input-row">
                    <input id="custom-phrase" type="text" value={customInput} onChange={(event) => setCustomInput(event.target.value)} placeholder="A name, project, or other phrase" autoComplete="off" />
                    <button className="button button-secondary" type="submit">＋ Add phrase</button>
                  </div>
                  {customError && <p className="inline-error" role="alert">{customError}</p>}
                  {customPhrases.length > 0 && <p className="custom-count">{customPhrases.length} custom {customPhrases.length === 1 ? "phrase" : "phrases"} added to this review.</p>}
                </form>

                <div className="detection-caveat"><span aria-hidden="true">ⓘ</span><p>Pattern checks can miss sensitive details or flag harmless text. Give each match a quick look.</p></div>

                <div className="review-footer">
                  <button className="button button-primary preview-button" type="button" onClick={buildPreview}>
                    I’ve reviewed these · Build preview <span aria-hidden="true">→</span>
                  </button>
                  <span>{selectedCount} {selectedCount === 1 ? "detail" : "details"} set to redact</span>
                </div>

                {reviewComplete && preview && (
                  <section className="preview-section" aria-labelledby="preview-title">
                    <div className="preview-heading">
                      <div>
                        <span className="section-kicker">STEP 03 · HAVE A LOOK</span>
                        <h2 id="preview-title">Your cleaned copy</h2>
                      </div>
                      <span className="clean-badge"><span /> Preview ready</span>
                    </div>
                    <div className="preview-summary">
                      <span className="summary-icon" aria-hidden="true">✓</span>
                      <p><strong>{preview.redactionCount} {preview.redactionCount === 1 ? "detail" : "details"} replaced</strong><br />{preview.labels.length > 0 ? preview.labels.map((label) => `[${label}]`).join("  ·  ") : "No replacement labels needed"}</p>
                    </div>
                    <pre className="preview-text" aria-label="Cleaned transcript preview">{preview.text}</pre>
                    <div className="download-row">
                      <p>Give the cleaned copy one last look before saving.</p>
                      <button className="button button-download" type="button" onClick={() => downloadTranscript(preview.text, transcript.fileName, transcript.format)}>
                        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5v9m0 0 3.5-3.5M10 11.5 6.5 8M3.5 13v3h13v-3" /></svg>
                        Download .{transcript.format}
                      </button>
                    </div>
                  </section>
                )}
              </div>
            )}
          </section>

          <aside className="side-column" aria-label="Privacy, detection, and profile information">
            <a className="github-card" href="https://github.com/ayan-x06" target="_blank" rel="noopener noreferrer" aria-label="Open the GitHub profile for ayan-x06 in a new tab">
              <span className="github-avatar-frame" aria-hidden="true"><img className="github-avatar" src={githubAvatar} alt="" /></span>
              <span className="github-copy">
                <span className="section-kicker">FIND ME ON GITHUB</span>
                <strong>ayan-x06</strong>
                <span>Projects, code &amp; more</span>
              </span>
              <span className="github-arrow" aria-hidden="true">↗</span>
            </a>

            <section className="privacy-card">
              <div className="privacy-card-top"><span className="privacy-card-icon" aria-hidden="true">◈</span><span className="section-kicker">PRIVATE BY DESIGN</span></div>
              <h2>Your words<br />stay yours.</h2>
              <p>CleanShare runs on your device. Your transcript isn’t sent to a server or saved for later.</p>
              <ul>
                <li><span>✓</span> In-browser processing</li>
                <li><span>✓</span> No account or AI calls</li>
                <li><span>✓</span> Clear to forget everything</li>
              </ul>
              <div className="privacy-foot"><span className="privacy-dot" /> Local session only</div>
            </section>

            <section className="detect-card">
              <span className="section-kicker">WHAT WE LOOK FOR</span>
              <h2>A helpful first pass</h2>
              <p>CleanShare checks for common patterns. You decide what belongs in the final copy.</p>
              <div className="detect-tags"><span>Email</span><span>API keys</span><span>Tokens</span><span>Phone</span><span>File paths</span><span>Your phrases</span></div>
            </section>


            <div className="gentle-note"><span aria-hidden="true">✳</span><p>Keep your original file as is. CleanShare only makes a separate copy to download.</p></div>
          </aside>
        </div>

        <footer className="page-footer">
          <span>CleanShare <span className="footer-separator">·</span> A calmer way to share</span>
          <span>Text stays on this device</span>
        </footer>
      </main>
    </div>
  );
}

export default App;


