"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { curriculum } from "../lib/curriculum";
import { calculateDayStatus, calculateOverallProgress, createEmptyProgress, importProgress } from "../lib/progress";
import { loadSystemProgress, saveSystemProgress } from "../lib/system-memory";
import type { AiUse, DayProgress, ProgressState } from "../lib/types";

const STORAGE_KEY = "self-improvement-progress-v1";
const EMPTY_DAY: DayProgress = { completedTaskIds: [], notes: "", difficulty: null, aiUse: "none" };

function loadProgress(storage?: Storage): ProgressState {
  if (!storage) return createEmptyProgress();
  const raw = storage.getItem(STORAGE_KEY);
  return raw ? importProgress(raw, createEmptyProgress()).progress : createEmptyProgress();
}

interface SystemMemoryAdapter {
  load: () => Promise<ProgressState | null>;
  save: (progress: ProgressState) => Promise<void>;
}

export function Tracker({ storage, systemMemory: suppliedSystemMemory }: { storage?: Storage; systemMemory?: SystemMemoryAdapter | null }) {
  const browserStorage = storage ?? (typeof window === "undefined" ? undefined : window.localStorage);
  const systemMemory = useMemo<SystemMemoryAdapter | null>(() => {
    if (suppliedSystemMemory !== undefined) return suppliedSystemMemory;
    if (storage) return null;
    return { load: () => loadSystemProgress(), save: (next) => saveSystemProgress(next) };
  }, [storage, suppliedSystemMemory]);
  const [progress, setProgress] = useState(createEmptyProgress);
  const [message, setMessage] = useState("");
  const [storageMode, setStorageMode] = useState<"checking" | "system" | "browser">(systemMemory ? "checking" : "browser");
  const importInput = useRef<HTMLInputElement>(null);
  const localChanges = useRef(false);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const day = curriculum[progress.selectedDay - 1] ?? curriculum[0];
  const dayProgress = progress.days[day.id] ?? EMPTY_DAY;
  const requiredIds = day.tasks.filter((task) => task.required).map((task) => task.id);
  const dayStatus = calculateDayStatus(dayProgress.completedTaskIds, requiredIds);
  const allRequiredIds = useMemo(() => curriculum.flatMap((item) => item.tasks.filter((task) => task.required).map((task) => task.id)), []);
  const allCompletedIds = Object.values(progress.days).flatMap((item) => item.completedTaskIds);
  const overall = calculateOverallProgress(allCompletedIds, allRequiredIds);
  const completedDays = curriculum.filter((item) => {
    const saved = progress.days[item.id] ?? EMPTY_DAY;
    return calculateDayStatus(saved.completedTaskIds, item.tasks.filter((task) => task.required).map((task) => task.id)) === "complete";
  }).length;

  useEffect(() => {
    let cancelled = false;
    const browserProgress = loadProgress(browserStorage);
    // Browser-only progress must hydrate after the server's deterministic first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgress(browserProgress);
    if (!systemMemory) return;

    systemMemory.load().then(async (systemProgress) => {
      if (cancelled) return;
      if (systemProgress && !localChanges.current) {
        setProgress(systemProgress);
        browserStorage?.setItem(STORAGE_KEY, JSON.stringify(systemProgress));
      } else if (!systemProgress) {
        await systemMemory.save(browserProgress);
      }
      if (!cancelled) setStorageMode("system");
    }).catch(() => {
      if (!cancelled) setStorageMode("browser");
    });

    return () => {
      cancelled = true;
    };
  }, [browserStorage, systemMemory]);

  function save(next: ProgressState) {
    localChanges.current = true;
    setProgress(next);
    browserStorage?.setItem(STORAGE_KEY, JSON.stringify(next));
    if (systemMemory) {
      saveQueue.current = saveQueue.current
        .catch(() => undefined)
        .then(() => systemMemory.save(next))
        .then(() => setStorageMode("system"))
        .catch(() => setStorageMode("browser"));
    }
  }

  function selectDay(selectedDay: number) {
    save({ ...progress, selectedDay });
    const today = document.querySelector("#today");
    if (today && "scrollIntoView" in today) today.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function updateDay(change: Partial<DayProgress>) {
    save({ ...progress, days: { ...progress.days, [day.id]: { ...EMPTY_DAY, ...dayProgress, ...change } } });
  }

  function toggleTask(taskId: string) {
    const checked = dayProgress.completedTaskIds.includes(taskId);
    updateDay({ completedTaskIds: checked ? dayProgress.completedTaskIds.filter((id) => id !== taskId) : [...dayProgress.completedTaskIds, taskId] });
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `interview-prep-progress-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage("Backup exported.");
  }

  async function handleImport(file?: File) {
    if (!file) return;
    const result = importProgress(await file.text(), progress);
    if (!result.ok) return setMessage(result.error ?? "Import failed.");
    save(result.progress);
    setMessage("Progress restored from backup.");
  }

  function resetProgress() {
    if (!window.confirm("Reset all tracker progress? Export a backup first if you may need it.")) return;
    save(createEmptyProgress());
    setMessage("Progress reset.");
  }

  const totalMinutes = day.resources.reduce((sum, item) => sum + item.minutes, 0) + day.tasks.filter((task) => task.required).reduce((sum, item) => sum + item.minutes, 0);
  const statusLabel = dayStatus === "complete" ? "Complete" : dayStatus === "partial" ? "In progress" : "Not started";

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#today" aria-label="Self Improvement home"><span className="brand-mark">SI</span><span><strong>Self Improvement</strong><small>engineering foundations</small></span></a>
        <nav aria-label="Page sections"><a href="#today">Today</a><a href="#roadmap">Roadmap</a><a href="#progress">Progress</a></nav>
        <div className="top-progress" aria-label={`${overall}% overall progress`}><span>{overall}%</span><i><b style={{ width: `${overall}%` }} /></i></div>
      </header>

      <section className="hero" id="today">
        <div><p className="eyebrow">30-day foundation cycle</p><h1>Build the reflex.<br /><em>Keep the judgement.</em></h1><p>Short videos, exact exercises, honest evidence. DSA stays in your own lane; this tracker rebuilds implementation fluency and system-design depth.</p></div>
        <div className="hero-stat"><strong>{completedDays}<span>/30</span></strong><p>days complete</p><div className="ring" style={{ "--progress": `${overall * 3.6}deg` } as React.CSSProperties}><span>{overall}%</span></div></div>
      </section>

      <div className="workspace">
        <aside className="day-rail" aria-label="30 day navigator">
          <div className="rail-heading"><span>DAY</span><span>STATUS</span></div>
          <div className="day-grid">{curriculum.map((item) => {
            const saved = progress.days[item.id] ?? EMPTY_DAY;
            const status = calculateDayStatus(saved.completedTaskIds, item.tasks.filter((task) => task.required).map((task) => task.id));
            return <button key={item.id} className={`day-button ${item.day === day.day ? "active" : ""} ${status}`} onClick={() => selectDay(item.day)} aria-label={`Open day ${item.day}: ${item.title}`}><span>{String(item.day).padStart(2, "0")}</span><i /><small>{item.title}</small></button>;
          })}</div>
        </aside>

        <article className="day-sheet">
          <div className="day-kicker"><span>Day {String(day.day).padStart(2, "0")}</span><span>{totalMinutes} min</span><span className={`status ${dayStatus}`}>{statusLabel}</span></div>
          <h2>{day.title}</h2><p className="objective">{day.objective}</p>
          {day.revisionPaths && <section className="branch-card"><h3>Choose one path</h3><div><p><strong>If behind</strong>{day.revisionPaths.behind}</p><p><strong>If on track</strong>{day.revisionPaths.onTrack}</p></div></section>}
          {day.resources.length > 0 && <section><div className="section-title"><span>01</span><h3>Learn briefly</h3></div><div className="resource-grid">{day.resources.map((resource) => <a className="resource-card" href={resource.url} target="_blank" rel="noreferrer" key={`${resource.url}-${resource.instruction}`}><div><span className={`resource-kind ${resource.kind}`}>{resource.kind === "video" ? "▶ Video" : "↗ Reference"}</span><span>{resource.minutes} min</span></div><h4>{resource.title}</h4><p>{resource.instruction}</p>{resource.kind === "video" && <small>Pause · predict/recreate · note 3 bullets</small>}</a>)}</div></section>}
          <section><div className="section-title"><span>{day.resources.length ? "02" : "01"}</span><h3>Do the work</h3></div><div className="prompt-card"><p>{day.prompt}</p><ul>{day.constraints.map((item) => <li key={item}>{item}</li>)}</ul></div></section>
          <section><div className="section-title"><span>{day.resources.length ? "03" : "02"}</span><h3>Checklist</h3></div><div className="task-list">{day.tasks.map((task) => <label key={task.id} className={dayProgress.completedTaskIds.includes(task.id) ? "checked" : ""}><input type="checkbox" checked={dayProgress.completedTaskIds.includes(task.id)} onChange={() => toggleTask(task.id)} aria-label={`Task: ${task.label}`} /><span className="checkmark">✓</span><span>{task.label}</span><time>{task.minutes}m</time></label>)}</div></section>
          <section className="done-card"><div className="section-title"><span>✓</span><h3>Definition of done</h3></div><ul>{day.definitionOfDone.map((item) => <li key={item}>{item}</li>)}</ul><p><strong>Artifact</strong><code>{day.artifact}</code></p></section>
        </article>

        <aside className="reflection" id="progress"><div className="sticky-panel"><p className="eyebrow">Evidence log</p><h3>Close the loop</h3><label htmlFor="notes">Daily notes</label><textarea id="notes" value={dayProgress.notes} onChange={(event) => updateDay({ notes: event.target.value })} placeholder="Where did you pause? What came back?" />
          <fieldset><legend>Difficulty</legend><div className="difficulty">{[1, 2, 3, 4, 5].map((value) => <button type="button" key={value} className={dayProgress.difficulty === value ? "selected" : ""} onClick={() => updateDay({ difficulty: value })} aria-label={`Difficulty ${value}`}>{value}</button>)}</div></fieldset>
          <label htmlFor="ai-use">AI used after attempt</label><select id="ai-use" value={dayProgress.aiUse} onChange={(event) => updateDay({ aiUse: event.target.value as AiUse })}><option value="none">None</option><option value="review_only">Review only</option><option value="implementation_help">Implementation help</option></select>
          <div className={`storage-state ${storageMode}`}><strong>Storage</strong><span>{storageMode === "system" ? "This Mac + browser" : storageMode === "checking" ? "Connecting to this Mac…" : "Browser only"}</span><p>{storageMode === "system" ? "Progress is also written to data/progress.json and stays out of Git." : "Browser storage remains active. Start with the launcher to enable the machine-local file."}</p></div>
          <div className="ai-boundary"><strong>AI boundary</strong><p>{day.aiBoundary}</p></div>
          <div className="backup-actions"><button onClick={exportBackup}>Export JSON</button><button onClick={() => importInput.current?.click()}>Import</button><input ref={importInput} hidden type="file" accept="application/json" onChange={(event) => handleImport(event.target.files?.[0])} /><button className="danger" onClick={resetProgress}>Reset</button></div>{message && <p className="message" role="status">{message}</p>}
        </div></aside>
      </div>

      <section className="roadmap" id="roadmap"><div className="roadmap-heading"><p className="eyebrow">The full path</p><h2>Four weeks of deliberate practice.<br /><em>Two days to measure it.</em></h2></div>{[1, 2, 3, 4, 5].map((week) => <div className="week" key={week}><h3>Week {week}<span>{week === 1 ? "Coding reflex" : week === 2 ? "Service foundations" : week === 3 ? "Correctness under failure" : week === 4 ? "Cross-stack depth" : "Assessment"}</span></h3><div>{curriculum.filter((item) => item.week === week).map((item) => <button key={item.id} onClick={() => selectDay(item.day)} aria-label={`Open day ${item.day}: ${item.title}`}><span>{String(item.day).padStart(2, "0")}</span><p>{item.title}<small>{item.type.replaceAll("_", " ")} · {item.resources.reduce((sum, res) => sum + res.minutes, 0) + item.tasks.reduce((sum, task) => sum + task.minutes, 0)} min</small></p><b>→</b></button>)}</div></div>)}</section>
      <footer><p>Self Improvement · local only · progress stays in this browser</p><a href="#today">Back to today ↑</a></footer>
    </main>
  );
}
