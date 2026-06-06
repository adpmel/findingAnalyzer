import type { SapObject } from "../model/sap-object";
import type { SourceCodeReader } from "../reader/source-code-reader";
import type { AdtClient } from "./adt-client";

const SIMPLE_SOURCE_PATHS: Readonly<Record<string, string>> = {
  PROG: "/sap/bc/adt/programs/programs/{name}/source/main",
  INCL: "/sap/bc/adt/programs/includes/{name}/source/main",
  CLAS: "/sap/bc/adt/oo/classes/{name}/source/main",
  INTF: "/sap/bc/adt/oo/interfaces/{name}/source/main",
  FUGR: "/sap/bc/adt/functions/groups/{name}/source/main"
};

const INCLUDE_PATTERN = /^\s*INCLUDE\s+([A-Z0-9_/]+)\s*\./gim;
const SOURCE_SUFFIX = "/source/main";

/**
 * Reads SAP source code through ABAP Development Tools REST APIs.
 *
 * Supported object types mirror the previous Python implementation: PROG,
 * INCL, CLAS, INTF, FUGR, FUNC and METH.
 */
export class AdtSourceCodeReader implements SourceCodeReader {
  public constructor(private readonly client: AdtClient) {}

  public async readSource(objectType: string, objectName: string): Promise<SapObject | null> {
    const normalizedType = objectType.toUpperCase();
    const normalizedName = objectName.toUpperCase();

    try {
      const source = await this.fetchSource(normalizedType, normalizedName);
      if (source === null) {
        return null;
      }

      return {
        objectType: normalizedType,
        objectName: normalizedName,
        sourceCode: source
      };
    } catch {
      return null;
    }
  }

  public async objectExists(objectType: string, objectName: string): Promise<boolean> {
    const normalizedType = objectType.toUpperCase();
    const normalizedName = objectName.toUpperCase();

    try {
      const path = this.sourcePath(normalizedType, normalizedName);
      if (path === null) {
        return (await this.readSource(normalizedType, normalizedName)) !== null;
      }

      return this.client.exists(path);
    } catch {
      return false;
    }
  }

  public async testConnection(): Promise<void> {
    try {
      await this.client.getXml("/sap/bc/adt/discovery");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown ADT error.";
      throw new Error(`Cannot connect to SAP through ADT (${this.client.baseURL}): ${message}`);
    }
  }

  private async fetchSource(objectType: string, objectName: string): Promise<string | null> {
    if (objectType === "FUNC") {
      return this.fetchFunctionModule(objectName);
    }

    if (objectType === "METH") {
      return this.fetchMethodClass(objectName);
    }

    if (objectType === "PROG") {
      return this.fetchProgramWithIncludes(objectName);
    }

    const template = SIMPLE_SOURCE_PATHS[objectType];
    if (!template) {
      return null;
    }

    const path = (await this.resolveSourcePath(objectType, objectName)) ?? template.replace("{name}", objectName.toLowerCase());
    return this.client.getText(path);
  }

  private sourcePath(objectType: string, objectName: string): string | null {
    if (objectType === "FUNC" || objectType === "METH") {
      return null;
    }

    const template = SIMPLE_SOURCE_PATHS[objectType];
    return template ? template.replace("{name}", objectName.toLowerCase()) : null;
  }

  private async fetchProgramWithIncludes(programName: string): Promise<string | null> {
    return this.fetchSourceWithIncludes("PROG", programName, new Set<string>());
  }

  private async fetchSourceWithIncludes(objectType: string, objectName: string, visited: Set<string>): Promise<string | null> {
    const key = `${objectType}:${objectName.toUpperCase()}`;
    if (visited.has(key)) {
      return `\n* INCLUDE ${objectName.toUpperCase()} omitted: circular reference.\n`;
    }

    visited.add(key);
    const source = await this.fetchPlainSource(objectType, objectName);
    if (source === null) {
      return null;
    }

    const parts = [source];
    for (const includeName of this.extractIncludes(source)) {
      const includeSource = await this.fetchSourceWithIncludes("INCL", includeName, visited);
      parts.push(
        includeSource === null
          ? `\n* INCLUDE ${includeName} not found through ADT.\n`
          : `\n\n* >>> BEGIN INCLUDE ${includeName}\n${includeSource}\n* <<< END INCLUDE ${includeName}\n`
      );
    }

    visited.delete(key);
    return parts.join("\n");
  }

  private async fetchPlainSource(objectType: string, objectName: string): Promise<string | null> {
    for (const path of this.candidateSourcePaths(objectType, objectName)) {
      try {
        return await this.client.getText(path);
      } catch {
        continue;
      }
    }

    const path = await this.resolveSourcePath(objectType, objectName);
    return path ? this.client.getText(path) : null;
  }

  private candidateSourcePaths(objectType: string, objectName: string): string[] {
    const name = objectName.toLowerCase();

    if (objectType === "PROG") {
      return [
        SIMPLE_SOURCE_PATHS.PROG!.replace("{name}", name),
        SIMPLE_SOURCE_PATHS.INCL!.replace("{name}", name)
      ];
    }

    const template = SIMPLE_SOURCE_PATHS[objectType];
    return template ? [template.replace("{name}", name)] : [];
  }

  private extractIncludes(source: string): string[] {
    const includes: string[] = [];
    const seen = new Set<string>();

    for (const match of source.matchAll(INCLUDE_PATTERN)) {
      const matchIndex = match.index ?? 0;
      const lineStart = source.lastIndexOf("\n", matchIndex) + 1;
      if (source.slice(lineStart, matchIndex).trimStart().startsWith("*")) {
        continue;
      }

      const includeName = match[1]?.toUpperCase();
      if (includeName && !seen.has(includeName)) {
        includes.push(includeName);
        seen.add(includeName);
      }
    }

    return includes;
  }

  private async resolveSourcePath(objectType: string, objectName: string): Promise<string | null> {
    const searchType = objectType === "INCL" ? "REPS" : objectType;
    let xml: string;

    try {
      xml = await this.client.getXml("/sap/bc/adt/repository/informationsystem/search", {
        operation: "quickSearch",
        query: objectName,
        maxResults: "20",
        objectType: searchType
      });
    } catch {
      return null;
    }

    const objectNameLower = objectName.toLowerCase();
    let fallbackUri: string | null = null;

    for (const uri of extractAdtUris(xml)) {
      const uriLower = uri.toLowerCase();
      if (!uriLower.includes(objectNameLower)) {
        continue;
      }

      if ((objectType === "PROG" || objectType === "INCL") && !uriLower.includes("/sap/bc/adt/programs/")) {
        continue;
      }

      const sourceUri = this.toSourceUri(uri);
      if (objectType === "INCL" && (uriLower.includes("/programs/includes/") || uriLower.includes("/programs/programs/"))) {
        return sourceUri;
      }

      if (objectType === "PROG" && uriLower.includes("/programs/programs/")) {
        return sourceUri;
      }

      fallbackUri ??= sourceUri;
    }

    return fallbackUri;
  }

  private toSourceUri(uri: string): string {
    return uri.endsWith(SOURCE_SUFFIX) ? uri : `${uri.replace(/\/+$/, "")}${SOURCE_SUFFIX}`;
  }

  private async fetchFunctionModule(functionName: string): Promise<string | null> {
    const functionGroup = await this.resolveFunctionGroup(functionName);
    if (functionGroup === null) {
      return null;
    }

    return this.client.getText(
      `/sap/bc/adt/functions/groups/${functionGroup.toLowerCase()}/fmodules/${functionName.toLowerCase()}/source/main`
    );
  }

  private async resolveFunctionGroup(functionName: string): Promise<string | null> {
    try {
      const xml = await this.client.getXml("/sap/bc/adt/repository/informationsystem/search", {
        operation: "quickSearch",
        query: functionName,
        maxResults: "1",
        objectType: "FUNC"
      });

      for (const uri of extractAdtUris(xml)) {
        if (!uri.includes("/fmodules/")) {
          continue;
        }

        const parts = uri.split("/");
        const groupIndex = parts.indexOf("groups");
        const functionGroup = parts[groupIndex + 1];
        if (groupIndex >= 0 && functionGroup) {
          return functionGroup.toUpperCase();
        }
      }
    } catch {
      return null;
    }

    return null;
  }

  private async fetchMethodClass(objectName: string): Promise<string | null> {
    if (!objectName.includes("=>")) {
      return null;
    }

    const [className] = objectName.split("=>");
    if (!className) {
      return null;
    }

    return this.client.getText(SIMPLE_SOURCE_PATHS.CLAS!.replace("{name}", className.toLowerCase()));
  }
}

function extractAdtUris(xml: string): string[] {
  return [...xml.matchAll(/\b(?:adtcore:)?uri="([^"]+)"/g)].map((match) => match[1]).filter((uri): uri is string => Boolean(uri));
}
