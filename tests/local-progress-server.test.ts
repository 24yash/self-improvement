import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createProgressServer } from "../local-progress-server.mjs";

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((cleanup) => cleanup()));
});

describe("local progress server", () => {
  it("persists valid progress atomically and returns it", async () => {
    const directory = await mkdtemp(join(tmpdir(), "self-improvement-progress-"));
    const filePath = join(directory, "progress.json");
    const running = await createProgressServer({ filePath, port: 0 });
    cleanups.push(async () => {
      await running.close();
      await rm(directory, { recursive: true, force: true });
    });

    const progress = { schemaVersion: 1, selectedDay: 7, days: {} };
    const write = await fetch(`${running.url}/progress`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(progress),
    });

    expect(write.status).toBe(204);
    expect(JSON.parse(await readFile(filePath, "utf8"))).toEqual(progress);
    const read = await fetch(`${running.url}/progress`);
    expect(await read.json()).toEqual(progress);
  });

  it("rejects malformed progress without creating a file", async () => {
    const directory = await mkdtemp(join(tmpdir(), "self-improvement-progress-"));
    const filePath = join(directory, "progress.json");
    const running = await createProgressServer({ filePath, port: 0 });
    cleanups.push(async () => {
      await running.close();
      await rm(directory, { recursive: true, force: true });
    });

    const response = await fetch(`${running.url}/progress`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ selectedDay: 99 }),
    });

    expect(response.status).toBe(400);
    expect(await fetch(`${running.url}/progress`).then((result) => result.status)).toBe(204);
  });
});
