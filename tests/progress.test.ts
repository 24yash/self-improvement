import { describe, expect, it } from "vitest";
import {
  calculateDayStatus,
  calculateOverallProgress,
  createEmptyProgress,
  importProgress,
} from "../app/lib/progress";

describe("progress", () => {
  it("marks a day complete only when all required tasks are complete", () => {
    expect(calculateDayStatus(["watch"], ["watch", "build"])).toBe("partial");
    expect(calculateDayStatus(["watch", "build"], ["watch", "build"])).toBe(
      "complete",
    );
  });

  it("derives overall percentage from required tasks", () => {
    expect(calculateOverallProgress(["a", "b"], ["a", "b", "c", "d"])).toBe(
      50,
    );
  });

  it("rejects malformed imports without changing the current progress", () => {
    const current = createEmptyProgress();
    current.selectedDay = 7;
    const result = importProgress("not-json", current);
    expect(result.ok).toBe(false);
    expect(result.progress.selectedDay).toBe(7);
  });
});
