export type DayType =
  | "weekday"
  | "weekend_build"
  | "weekend_design"
  | "revision"
  | "assessment";

export type Category =
  | "coding"
  | "system_design"
  | "project"
  | "revision"
  | "assessment";

export type ResourceKind = "video" | "reference";

export interface Resource {
  kind: ResourceKind;
  title: string;
  url: string;
  instruction: string;
  minutes: number;
}

export interface DailyTask {
  id: string;
  label: string;
  minutes: number;
  required: boolean;
}

export interface CurriculumDay {
  id: string;
  day: number;
  week: number;
  title: string;
  type: DayType;
  categories: Category[];
  objective: string;
  resources: Resource[];
  prompt: string;
  constraints: string[];
  tasks: DailyTask[];
  definitionOfDone: string[];
  artifact: string;
  aiBoundary: string;
  reflection: string;
  stretch?: string;
  revisionPaths?: { behind: string; onTrack: string };
}

export type AiUse = "none" | "review_only" | "implementation_help";

export interface DayProgress {
  completedTaskIds: string[];
  notes: string;
  difficulty: number | null;
  aiUse: AiUse;
}

export interface ProgressState {
  schemaVersion: 1;
  selectedDay: number;
  days: Record<string, DayProgress>;
}
