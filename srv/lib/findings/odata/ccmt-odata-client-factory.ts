import { CcmtODataClient } from "./ccmt-odata-client";

type CcmtODataEnvironment = NodeJS.ProcessEnv;

/**
 * Creates CCMT OData clients from environment configuration.
 */
export class CcmtODataClientFactory {
  public createFromEnvironment(environment: CcmtODataEnvironment = process.env): CcmtODataClient {
    const baseUrl = readBaseUrl(environment);

    return new CcmtODataClient({
      baseUrl,
      client: environment.CCMT_ODATA_CLIENT || "100",
      user: requireEnv(environment, "CCMT_ODATA_USER"),
      password: requireEnv(environment, "CCMT_ODATA_PASSWORD"),
      verifySsl: readBoolean(environment.CCMT_ODATA_VERIFY_SSL, true),
      connectTimeoutMs: readPositiveInteger(environment.CCMT_ODATA_CONNECT_TIMEOUT_MS, 30000, "CCMT_ODATA_CONNECT_TIMEOUT_MS")
    });
  }
}

function readBaseUrl(environment: CcmtODataEnvironment): string {
  if (environment.CCMT_ODATA_BASE_URL && environment.CCMT_ODATA_BASE_URL.trim().length > 0) {
    return environment.CCMT_ODATA_BASE_URL.trim();
  }

  const fullUrl = environment.CCMT_PROJECTS_ODATA_URL || environment.CCMT_FINDINGS_ODATA_URL;
  if (fullUrl && fullUrl.trim().length > 0) {
    return new URL(fullUrl.trim()).origin;
  }

  throw new Error("Environment variable CCMT_ODATA_BASE_URL is required when no full CCMT OData URL is configured.");
}

function requireEnv(environment: CcmtODataEnvironment, name: string): string {
  const value = environment[name];
  if (!value) {
    throw new Error(`Environment variable ${name} is required.`);
  }

  return value;
}

function readBoolean(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined) {
    return defaultValue;
  }

  return value.toLowerCase() === "true";
}

function readPositiveInteger(value: string | undefined, defaultValue: number, name: string): number {
  if (value === undefined || value.trim().length === 0) {
    return defaultValue;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }

  return parsed;
}
