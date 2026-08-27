import type { ProgressState } from "./types";

export function calculateDayStatus(
  completedIds: string[],
  requiredIds: string[],
): "not_started" | "partial" | "complete" {
  const completed = new Set(completedIds);
  const completeCount = requiredIds.filter((id) => completed.has(id)).length;
  if (completeCount === 0) return "not_started";
  return completeCount === requiredIds.length ? "complete" : "partial";
}

export function calculateOverallProgress(
  completedIds: string[],
  requiredIds: string[],
): number {
  if (requiredIds.length === 0) return 0;
  const completed = new Set(completedIds);
  const completeCount = requiredIds.filter((id) => completed.has(id)).length;
  return Math.round((completeCount / requiredIds.length) * 100);
}

export function createEmptyProgress(): ProgressState {
  return { schemaVersion: 1, selectedDay: 1, days: {} };
}

export function importProgress(
  raw: string,
  current: ProgressState,
): { ok: boolean; progress: ProgressState; error?: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    if (
      parsed.schemaVersion !== 1 ||
      !Number.isInteger(parsed.selectedDay) ||
      Number(parsed.selectedDay) < 1 ||
      Number(parsed.selectedDay) > 30 ||
      !parsed.days ||
      typeof parsed.days !== "object"
    ) {
      throw new Error("Unsupported or malformed progress file");
    }
    return { ok: true, progress: parsed as ProgressState };
  } catch {
    return {
      ok: false,
      progress: current,
      error: "That file is not a valid Interview Prep progress backup.",
    };
  }
}
