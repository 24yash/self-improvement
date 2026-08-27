import { describe, expect, it } from "vitest";
import { curriculum } from "../app/lib/curriculum";
import { validateCurriculum } from "../app/lib/curriculum-validation";

describe("curriculum", () => {
  it("contains the complete sequential plan", () => {
    expect(curriculum).toHaveLength(30);
    expect(curriculum.map((day) => day.day)).toEqual(
      Array.from({ length: 30 }, (_, index) => index + 1),
    );
    expect(new Set(curriculum.map((day) => day.id)).size).toBe(30);
    expect(
      curriculum.filter((day) => day.type === "revision").map((day) => day.day),
    ).toEqual([5, 12, 19, 26]);
  });

  it("fits video-led learning inside every time budget", () => {
    expect(validateCurriculum(curriculum)).toEqual([]);
    const learningDays = curriculum.filter(
      (day) => day.type !== "revision" && day.type !== "assessment",
    );
    expect(
      learningDays.filter((day) =>
        day.resources.some((resource) => resource.kind === "video"),
      ).length,
    ).toBeGreaterThanOrEqual(20);
  });

  it("keeps DSA outside this tracker", () => {
    const requiredLabels = curriculum.flatMap((day) =>
      day.tasks.filter((task) => task.required).map((task) => task.label),
    );
    expect(requiredLabels.join(" ")).not.toMatch(/leetcode|\bdsa\b|algorithm sheet/i);
  });
});
