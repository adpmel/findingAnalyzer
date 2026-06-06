import { Agent } from "undici";

export type CcmtODataClientOptions = {
  readonly baseUrl: string;
  readonly client: string;
  readonly user: string;
  readonly password: string;
  readonly verifySsl: boolean;
  readonly connectTimeoutMs: number;
};

/**
 * Low-level HTTP client for the Custom Code Migration OData services.
 */
export class CcmtODataClient {
  private readonly baseUrl: string;
  private readonly authorizationHeader: string;
  private readonly dispatcher: Agent;

  public constructor(private readonly options: CcmtODataClientOptions) {
    this.baseUrl = options.baseUrl;
    this.authorizationHeader = `Basic ${Buffer.from(`${options.user}:${options.password}`).toString("base64")}`;
    this.dispatcher = new Agent({
      connect: {
        timeout: options.connectTimeoutMs,
        ...(new URL(options.baseUrl).protocol === "https:" && !options.verifySsl ? { rejectUnauthorized: false } : {})
      }
    });
  }

  public get sapClient(): string {
    return this.options.client;
  }

  public async getJson(pathOrUrl: string, params?: Readonly<Record<string, string>>): Promise<string> {
    let response: Response;

    try {
      response = await fetch(this.url(pathOrUrl, params), {
        method: "GET",
        headers: {
          Accept: "application/json, */*;q=0.8",
          Authorization: this.authorizationHeader,
          "sap-client": this.options.client
        },
        dispatcher: this.dispatcher
      } as RequestInit & { dispatcher: Agent });
    } catch (error) {
      const cause = error instanceof Error && error.cause instanceof Error ? `: ${error.cause.message}` : "";
      const message = error instanceof Error ? error.message : "unknown fetch error";
      throw new Error(`CCMT OData request failed for ${pathOrUrl}: ${message}${cause}`);
    }

    if (!response.ok) {
      throw new Error(`CCMT OData request failed with status ${response.status} for ${pathOrUrl}.`);
    }

    const body = await response.text();
    const contentType = response.headers.get("content-type") ?? "";

    if (!isJsonResponse(contentType, body)) {
      if (isLoginRedirect(body)) {
        throw new Error(
          `Autenticacion fallida al llamar a ${pathOrUrl}: el sistema SAP devolvio una pagina de login en vez de JSON. ` +
            `Los sistemas SAP BTP ABAP no aceptan Basic Auth con usuarios de negocio (email). ` +
            `Configura un usuario de comunicacion (Communication User) y su Communication Arrangement, ` +
            `y usa esas credenciales en CCMT_ODATA_USER / CCMT_ODATA_PASSWORD.`
        );
      }

      throw new Error(
        `CCMT OData response is not JSON for ${pathOrUrl}. ` +
          `Status: ${response.status}. Content-Type: ${contentType || "unknown"}. ` +
          `Preview: ${previewBody(body)}`
      );
    }

    return body;
  }

  private url(pathOrUrl: string, params?: Readonly<Record<string, string>>): string {
    const url = new URL(pathOrUrl, this.baseUrl);

    if (!params || Object.keys(params).length === 0) {
      return url.toString();
    }

    // Build query string manually to avoid URLSearchParams percent-encoding '$' as '%24'.
    // OData system query options (e.g. $format, $filter) must keep the literal '$'.
    const existingParams = new Map(url.searchParams.entries());
    const merged = { ...Object.fromEntries(existingParams), ...params };
    const queryString = Object.entries(merged)
      .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
      .join("&");

    return `${url.origin}${url.pathname}?${queryString}`;
  }
}

function isJsonResponse(contentType: string, body: string): boolean {
  const normalizedContentType = contentType.toLowerCase();
  const trimmedBody = body.trimStart();

  return normalizedContentType.includes("json") || trimmedBody.startsWith("{") || trimmedBody.startsWith("[");
}

function isLoginRedirect(body: string): boolean {
  const normalized = body.toLowerCase();
  return (
    normalized.includes("fragmentafterlogin") ||
    normalized.includes("saml") ||
    (normalized.includes("<html") && normalized.includes("location.hash"))
  );
}

function previewBody(body: string): string {
  return body
    .replace(/\s+/gu, " ")
    .trim()
    .slice(0, 240);
}
