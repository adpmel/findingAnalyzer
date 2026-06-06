import type { SourceCodeWriter } from "../writer/source-code-writer";
import type { SapObject } from "../model/sap-object";
import type { AdtClient } from "./adt-client";

type AdtSourceCodeWriterOptions = {
  readonly transportRequest?: string | undefined;
};

type AdtObjectLock = {
  readonly lockHandle: string;
  readonly transportRequest: string | null;
};

const WRITABLE_SOURCE_PATHS: Readonly<Record<string, string>> = {
  PROG: "/sap/bc/adt/programs/programs/{name}/source/main",
  INCL: "/sap/bc/adt/programs/includes/{name}/source/main",
  CLAS: "/sap/bc/adt/oo/classes/{name}/source/main",
  INTF: "/sap/bc/adt/oo/interfaces/{name}/source/main",
  FUGR: "/sap/bc/adt/functions/groups/{name}/source/main"
};

/**
 * Writes SAP source code through ABAP Development Tools REST APIs.
 */
export class AdtSourceCodeWriter implements SourceCodeWriter {
  public constructor(
    private readonly client: AdtClient,
    private readonly options: AdtSourceCodeWriterOptions = {}
  ) {}

  public async readSource(objectType: string, objectName: string): Promise<SapObject | null> {
    const normalizedType = objectType.toUpperCase();
    const normalizedName = objectName.toUpperCase();
    const sourcePath = this.sourcePath(normalizedType, normalizedName);

    if (sourcePath === null) {
      return null;
    }

    try {
      return {
        objectType: normalizedType,
        objectName: normalizedName,
        sourceCode: await this.client.getText(sourcePath)
      };
    } catch {
      return null;
    }
  }

  public async writeSource(objectType: string, objectName: string, sourceCode: string): Promise<void> {
    const normalizedType = objectType.toUpperCase();
    const normalizedName = objectName.toUpperCase();
    const sourcePath = this.sourcePath(normalizedType, normalizedName);
    const objectUri = this.objectUri(normalizedType, normalizedName);

    if (sourcePath === null || objectUri === null) {
      throw new Error(`ADT write is not supported for object type '${normalizedType}'.`);
    }

    const lock = await this.lockObject(objectUri);
    const transportRequest = this.resolveTransportRequest(lock);

    try {
      await this.client.putText(
        sourcePath,
        sourceCode,
        {
          "X-sap-adt-lockhandle": lock.lockHandle
        },
        transportRequest ? { corrNr: transportRequest } : undefined
      );
    } finally {
      await this.unlockObject(objectUri, lock.lockHandle);
    }
  }

  public async activateSource(objectType: string, objectName: string): Promise<void> {
    const normalizedType = objectType.toUpperCase();
    const normalizedName = objectName.toUpperCase();
    const objectUri = this.objectUri(normalizedType, normalizedName);

    if (objectUri === null) {
      throw new Error(`ADT activation is not supported for object type '${normalizedType}'.`);
    }

    const response = await this.client.postXml(
      "/sap/bc/adt/activation",
      buildActivationRequest(objectUri),
      {
        method: "activate"
      }
    );

    assertActivationSuccess(response);
  }

  private sourcePath(objectType: string, objectName: string): string | null {
    const template = WRITABLE_SOURCE_PATHS[objectType];
    return template ? template.replace("{name}", objectName.toLowerCase()) : null;
  }

  private objectUri(objectType: string, objectName: string): string | null {
    const sourcePath = this.sourcePath(objectType, objectName);
    return sourcePath?.replace(/\/source\/main$/, "") ?? null;
  }

  private async lockObject(objectUri: string): Promise<AdtObjectLock> {
    const response = await this.client.post(objectUri, {
      _action: "LOCK",
      accessMode: "MODIFY"
    });
    const lockHandle = extractLockHandle(response);

    if (lockHandle === null) {
      throw new Error(`ADT lock for '${objectUri}' did not return a lock handle.`);
    }

    return {
      lockHandle,
      transportRequest: extractTransportRequest(response)
    };
  }

  private async unlockObject(objectUri: string, lockHandle: string): Promise<void> {
    await this.client.post(objectUri, {
      _action: "UNLOCK",
      lockHandle
    });
  }

  private resolveTransportRequest(lock: AdtObjectLock): string | null {
    if (lock.transportRequest !== null && lock.transportRequest.trim().length > 0) {
      return lock.transportRequest.trim();
    }

    const configuredTransportRequest = this.options.transportRequest?.trim();
    return configuredTransportRequest && configuredTransportRequest.length > 0 ? configuredTransportRequest : null;
  }
}

function buildActivationRequest(objectUri: string): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<adtcore:objectReferences xmlns:adtcore="http://www.sap.com/adt/core">',
    `  <adtcore:objectReference adtcore:uri="${escapeXml(objectUri)}"/>`,
    "</adtcore:objectReferences>"
  ].join("");
}

function assertActivationSuccess(response: string): void {
  const normalized = response.toLowerCase();
  if (
    normalized.includes("severity=\"error\"")
    || normalized.includes("<error")
    || normalized.includes("activation failed")
  ) {
    throw new Error(`ADT activation failed: ${extractReadableActivationMessage(response)}`);
  }
}

function extractReadableActivationMessage(response: string): string {
  const messages = [...response.matchAll(/\b(?:shortText|message|text)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((value): value is string => Boolean(value));

  if (messages.length > 0) {
    return messages.join(" | ");
  }

  return response.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 500) || "no activation details returned";
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function extractLockHandle(response: string): string | null {
  const match = response.match(/\b(?:LOCK_HANDLE|lockHandle|lockhandle)="([^"]+)"/);
  return match?.[1] ?? null;
}

function extractTransportRequest(response: string): string | null {
  const match = response.match(/\b(?:CORRNR|corrNr|corrnr)="([^"]+)"/);
  return match?.[1] ?? null;
}
