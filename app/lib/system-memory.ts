import type { ProgressState } from "./types";
import { createEmptyProgress, importProgress } from "./progress";

export const SYSTEM_PROGRESS_URL = "http://localhost:4174/progress";

export async function loadSystemProgress(
  fetcher: typeof fetch = fetch,
  url = SYSTEM_PROGRESS_URL,
): Promise<ProgressState | null> {
  const response = await fetcher(url);
  if (response.status === 204) return null;
  if (!response.ok) throw new Error(`Local progress read failed with HTTP ${response.status}`);
  const imported = importProgress(await response.text(), createEmptyProgress());
  if (!imported.ok) throw new Error("Local progress file is invalid");
  return imported.progress;
}

export async function saveSystemProgress(
  progress: ProgressState,
  fetcher: typeof fetch = fetch,
  url = SYSTEM_PROGRESS_URL,
): Promise<void> {
  const response = await fetcher(url, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(progress),
  });
  if (!response.ok) throw new Error(`Local progress write failed with HTTP ${response.status}`);
}
