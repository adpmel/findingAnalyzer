import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { extname, join, normalize } from "node:path";
import { readFile } from "node:fs/promises";
import type { ImportFindings } from "../../application/useCases/importFindings.js";
import type { ListFindings } from "../../application/useCases/listFindings.js";
import { ODataJsonFindingSource } from "../../infrastructure/sources/odataJsonFindingSource.js";

const MAX_BODY_BYTES = 15 * 1024 * 1024;

type HttpDependencies = {
  readonly importFindings: ImportFindings;
  readonly listFindings: ListFindings;
};

export function createHttpServer(dependencies: HttpDependencies): Server {
  return createServer(async (request, response) => {
    try {
      await routeRequest(request, response, dependencies);
    } catch (error) {
      writeJson(response, 500, {
        error: error instanceof Error ? error.message : "Unexpected server error."
      });
    }
  });
}

async function routeRequest(
  request: IncomingMessage,
  response: ServerResponse,
  dependencies: HttpDependencies
): Promise<void> {
  const url = new URL(request.url ?? "/", "http://localhost");

  if (request.method === "GET" && url.pathname === "/api/findings") {
    writeJson(response, 200, await dependencies.listFindings.execute());
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/findings/import") {
    const payload = JSON.parse(await readBody(request)) as unknown;
    const result = await dependencies.importFindings.execute(new ODataJsonFindingSource(payload));
    writeJson(response, 201, result);
    return;
  }

  if (request.method === "GET") {
    await serveStaticFile(url.pathname, response);
    return;
  }

  writeJson(response, 404, { error: "Route not found." });
}

async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;

  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.byteLength;

    if (size > MAX_BODY_BYTES) {
      throw new Error("Request body is too large.");
    }

    chunks.push(buffer);
  }

  return Buffer.concat(chunks).toString("utf8");
}

async function serveStaticFile(pathname: string, response: ServerResponse): Promise<void> {
  const publicRoot = join(process.cwd(), "public");
  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const normalizedPath = normalize(requestedPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = join(publicRoot, normalizedPath);

  if (!filePath.startsWith(publicRoot)) {
    writeJson(response, 403, { error: "Forbidden." });
    return;
  }

  try {
    const content = await readFile(filePath);
    response.writeHead(200, { "Content-Type": contentTypeFor(filePath) });
    response.end(content);
  } catch {
    writeJson(response, 404, { error: "Route not found." });
  }
}

function contentTypeFor(filePath: string): string {
  const extension = extname(filePath);
  const types: Readonly<Record<string, string>> = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8"
  };

  return types[extension] ?? "application/octet-stream";
}

function writeJson(response: ServerResponse, statusCode: number, payload: unknown): void {
  response.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}
