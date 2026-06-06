import { AdtClient } from "./adt-client";
import { AdtSourceCodeReader } from "./adt-reader";
import { AdtSourceCodeWriter } from "./adt-writer";

type AdtEnvironment = NodeJS.ProcessEnv;

/**
 * Creates ADT readers from environment variables.
 */
export class AdtReaderFactory {
  public createClientFromEnvironment(environment: AdtEnvironment = process.env): AdtClient {
    return createClientFromEnvironment(environment);
  }

  public createFromEnvironment(environment: AdtEnvironment = process.env): AdtSourceCodeReader {
    return new AdtSourceCodeReader(createClientFromEnvironment(environment));
  }

  public createWriterFromEnvironment(environment: AdtEnvironment = process.env): AdtSourceCodeWriter {
    return new AdtSourceCodeWriter(createClientFromEnvironment(environment), {
      transportRequest: readOptionalString(environment.SAP_ADT_TRANSPORT_REQUEST)
    });
  }
}

function createClientFromEnvironment(environment: AdtEnvironment): AdtClient {
    const host = requireEnv(environment, "SAP_ADT_HOST");
    const port = Number(requireEnv(environment, "SAP_ADT_PORT"));
    const client = requireEnv(environment, "SAP_ADT_CLIENT");
    const user = requireEnv(environment, "SAP_ADT_USER");
    const password = requireEnv(environment, "SAP_ADT_PASSWORD");
    const useSsl = readBoolean(environment.SAP_ADT_USE_SSL, true);
    const verifySsl = readBoolean(environment.SAP_ADT_VERIFY_SSL, true);
    const connectTimeoutMs = readPositiveInteger(environment.SAP_ADT_CONNECT_TIMEOUT_MS, 30000, "SAP_ADT_CONNECT_TIMEOUT_MS");

    if (!Number.isInteger(port)) {
      throw new Error("SAP_ADT_PORT must be a valid integer.");
    }

    return new AdtClient({
      host,
      port,
      client,
      user,
      password,
      useSsl,
      verifySsl,
      connectTimeoutMs
    });
}

function requireEnv(environment: AdtEnvironment, name: string): string {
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

function readOptionalString(value: string | undefined): string | undefined {
  if (value === undefined || value.trim().length === 0) {
    return undefined;
  }

  return value.trim();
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
