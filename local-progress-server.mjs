import { createServer } from "node:http";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const allowedOrigins = new Set([
  "http://localhost:4173",
  "http://127.0.0.1:4173",
]);

function isProgress(value) {
  return Boolean(
    value &&
      typeof value === "object" &&
      value.schemaVersion === 1 &&
      Number.isInteger(value.selectedDay) &&
      value.selectedDay >= 1 &&
      value.selectedDay <= 30 &&
      value.days &&
      typeof value.days === "object" &&
      !Array.isArray(value.days),
  );
}

function send(response, status, body = "") {
  response.statusCode = status;
  if (body) response.setHeader("content-type", "application/json; charset=utf-8");
  response.end(body);
}

async function readBody(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 5_000_000) throw new Error("Progress payload is too large");
  }
  return body;
}

export async function createProgressServer({ filePath, port = 4174, host = "localhost" }) {
  let writeQueue = Promise.resolve();
  const server = createServer(async (request, response) => {
    const origin = request.headers.origin;
    if (origin && !allowedOrigins.has(origin)) return send(response, 403);
    if (origin) response.setHeader("access-control-allow-origin", origin);
    response.setHeader("access-control-allow-methods", "GET, PUT, OPTIONS");
    response.setHeader("access-control-allow-headers", "content-type");

    if (request.method === "OPTIONS") return send(response, 204);
    if (request.url !== "/progress") return send(response, 404);

    if (request.method === "GET") {
      try {
        const raw = await readFile(filePath, "utf8");
        const parsed = JSON.parse(raw);
        return isProgress(parsed) ? send(response, 200, JSON.stringify(parsed)) : send(response, 500, JSON.stringify({ error: "Stored progress is invalid" }));
      } catch (error) {
        if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return send(response, 204);
        return send(response, 500, JSON.stringify({ error: "Unable to read progress" }));
      }
    }

    if (request.method === "PUT") {
      try {
        const parsed = JSON.parse(await readBody(request));
        if (!isProgress(parsed)) return send(response, 400, JSON.stringify({ error: "Invalid progress payload" }));
        writeQueue = writeQueue.then(async () => {
          await mkdir(dirname(filePath), { recursive: true });
          const temporaryPath = `${filePath}.tmp`;
          await writeFile(temporaryPath, `${JSON.stringify(parsed, null, 2)}\n`, "utf8");
          await rename(temporaryPath, filePath);
        });
        await writeQueue;
        return send(response, 204);
      } catch {
        return send(response, 400, JSON.stringify({ error: "Invalid progress payload" }));
      }
    }

    return send(response, 405);
  });

  await new Promise((resolveListening, reject) => {
    server.once("error", reject);
    server.listen(port, host, resolveListening);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Unable to determine local progress server address");

  return {
    url: `http://${host}:${address.port}`,
    close: () => new Promise((resolveClose, reject) => server.close((error) => (error ? reject(error) : resolveClose()))),
  };
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === currentFile) {
  const filePath = join(dirname(currentFile), "data", "progress.json");
  const running = await createProgressServer({ filePath });
  process.stdout.write(`Local progress: ${running.url}/progress\n`);
}
