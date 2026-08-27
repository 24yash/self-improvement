import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadSystemProgress, saveSystemProgress } from "../app/lib/system-memory";
import { createProgressServer } from "../local-progress-server.mjs";

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((cleanup) => cleanup()));
});

describe("system memory client", () => {
  it("returns no progress for a new machine store then round-trips saved progress", async () => {
    const directory = await mkdtemp(join(tmpdir(), "self-improvement-client-"));
    const running = await createProgressServer({ filePath: join(directory, "progress.json"), port: 0 });
    cleanups.push(async () => {
      await running.close();
      await rm(directory, { recursive: true, force: true });
    });

    expect(await loadSystemProgress(fetch, `${running.url}/progress`)).toBeNull();
    const progress = { schemaVersion: 1 as const, selectedDay: 12, days: {} };
    await saveSystemProgress(progress, fetch, `${running.url}/progress`);
    expect(await loadSystemProgress(fetch, `${running.url}/progress`)).toEqual(progress);
  });
});
