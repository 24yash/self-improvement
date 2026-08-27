import type { CurriculumDay } from "./types";

export function validateCurriculum(_days: readonly CurriculumDay[]): string[] {
  const days = _days;
  const errors: string[] = [];
  const ids = new Set<string>();
  const revisionDays: number[] = [];

  days.forEach((day, index) => {
    if (day.day !== index + 1) errors.push(`Day ${day.day}: numbering is not contiguous`);
    if (ids.has(day.id)) errors.push(`Day ${day.day}: duplicate id ${day.id}`);
    ids.add(day.id);
    if (day.week !== Math.ceil(day.day / 7)) errors.push(`Day ${day.day}: invalid week`);
    if (day.type === "revision") revisionDays.push(day.day);
    if (!day.tasks.some((task) => task.required)) errors.push(`Day ${day.day}: missing required task`);
    if (day.definitionOfDone.length === 0) errors.push(`Day ${day.day}: missing definition of done`);
    day.resources.forEach((resource) => {
      if (!resource.url.startsWith("https://")) errors.push(`Day ${day.day}: resource URL must use HTTPS`);
      if (resource.kind !== "video" && resource.kind !== "reference") errors.push(`Day ${day.day}: invalid resource kind`);
    });

    const resourceMinutes = day.resources.reduce((sum, item) => sum + item.minutes, 0);
    const workMinutes = day.tasks.filter((task) => task.required).reduce((sum, task) => sum + task.minutes, 0);
    const total = resourceMinutes + workMinutes;
    const weekend = day.type === "weekend_build" || day.type === "weekend_design";
    if (total > (weekend ? 180 : 45)) errors.push(`Day ${day.day}: time budget overflow (${total})`);
    if (weekend && resourceMinutes > 40) errors.push(`Day ${day.day}: weekend resources exceed 40 minutes`);
    if (weekend && workMinutes < 100) errors.push(`Day ${day.day}: weekend manual work is below 100 minutes`);
    if (!weekend && day.type !== "revision" && resourceMinutes > 15) errors.push(`Day ${day.day}: weekday resources exceed 15 minutes`);
    if (!weekend && day.type !== "revision" && workMinutes < 25) errors.push(`Day ${day.day}: weekday manual work is below 25 minutes`);
  });

  if (revisionDays.join(",") !== "5,12,19,26") errors.push("Revision days must be 5, 12, 19, and 26");
  return errors;
}
