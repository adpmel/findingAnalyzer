import { Agent } from "undici";

type AdtClientOptions = {
  readonly host: string;
  readonly port: number;
  readonly client: string;
  readonly user: string;
  readonly password: string;
  readonly useSsl: boolean;
  readonly verifySsl: boolean;
  readonly connectTimeoutMs: number;
};

type RequestOptions = {
  readonly accept: string;
  readonly params?: Readonly<Record<string, string>> | undefined;
  readonly method?: "GET" | "HEAD" | "POST" | "PUT";
  readonly body?: string;
  readonly contentType?: string;
  readonly headers?: Readonly<Record<string, string>>;
};

/**
 * Low-level HTTP client for SAP ADT REST APIs.
 *
 * It manages URL creation, SAP client header and Basic authentication. Higher
 * layers decide which ADT paths to call.
 */
export class AdtClient {
  private readonly baseUrl: string;
  private readonly authorizationHeader: string;
  private readonly dispatcher: Agent | undefined;
  private readonly cookies = new Map<string, string>();

  public constructor(private readonly options: AdtClientOptions) {
    const scheme = options.useSsl ? "https" : "http";
    this.baseUrl = `${scheme}://${options.host}:${options.port}`;
    this.authorizationHeader = `Basic ${Buffer.from(`${options.user}:${options.password}`).toString("base64")}`;
    this.dispatcher = new Agent({
      connect: {
        timeout: options.connectTimeoutMs,
        ...(options.useSsl && !options.verifySsl ? { rejectUnauthorized: false } : {})
      }
    });
  }

  public get baseURL(): string {
    return this.baseUrl;
  }

  public get sapClient(): string {
    return this.options.client;
  }

  public async getText(path: string): Promise<string> {
    const response = await this.request(path, {
      accept: "text/plain",
      method: "GET"
    });

    return response.text();
  }

  public async getXml(path: string, params?: Readonly<Record<string, string>>): Promise<string> {
    const response = await this.request(path, {
      accept: "application/atomsvc+xml, application/xml, */*;q=0.8",
      params,
      method: "GET"
    });

    return response.text();
  }

  public async getJson(path: string, params?: Readonly<Record<string, string>>): Promise<string> {
    const response = await this.request(path, {
      accept: "application/json, */*;q=0.8",
      params,
      method: "GET"
    });

    return response.text();
  }

  public async putText(
    path: string,
    body: string,
    headers?: Readonly<Record<string, string>>,
    params?: Readonly<Record<string, string>>
  ): Promise<void> {
    const csrfToken = await this.fetchCsrfToken();
    await this.request(path, {
      accept: "text/plain",
      params,
      method: "PUT",
      body,
      contentType: "text/plain; charset=utf-8",
      headers: {
        "x-csrf-token": csrfToken,
        ...(headers ?? {})
      }
    });
  }

  public async postXml(path: string, body: string, params?: Readonly<Record<string, string>>): Promise<string> {
    const csrfToken = await this.fetchCsrfToken();
    const response = await this.request(path, {
      accept: "application/xml, */*;q=0.8",
      params,
      method: "POST",
      body,
      contentType: "application/xml; charset=utf-8",
      headers: {
        "x-csrf-token": csrfToken
      }
    });

    return response.text();
  }

  public async post(path: string, params?: Readonly<Record<string, string>>): Promise<string> {
    const csrfToken = await this.fetchCsrfToken();
    const response = await this.request(path, {
      accept: "application/xml, */*;q=0.8",
      params,
      method: "POST",
      headers: {
        "x-csrf-token": csrfToken
      }
    });

    return response.text();
  }

  public async exists(path: string): Promise<boolean> {
    try {
      const response = await this.request(path, {
        accept: "text/plain",
        method: "HEAD"
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  private async request(path: string, options: RequestOptions): Promise<Response> {
    let response: Response;

    try {
      response = await fetch(this.url(path, options.params), {
        method: options.method ?? "GET",
        headers: {
          Accept: options.accept,
          Authorization: this.authorizationHeader,
          "sap-client": this.options.client,
          "X-sap-adt-sessiontype": "stateful",
          ...(this.cookieHeader() ? { Cookie: this.cookieHeader() } : {}),
          ...(options.contentType ? { "Content-Type": options.contentType } : {}),
          ...(options.headers ?? {})
        },
        body: options.body,
        dispatcher: this.dispatcher
      } as RequestInit & { dispatcher?: Agent });
    } catch (error) {
      const cause = error instanceof Error && error.cause instanceof Error ? `: ${error.cause.message}` : "";
      const message = error instanceof Error ? error.message : "unknown fetch error";
      throw new Error(`ADT request failed for ${path}: ${message}${cause}`);
    }

    if (!response.ok) {
      throw new Error(`ADT request failed with status ${response.status} for ${path}.`);
    }

    this.rememberCookies(response);
    return response;
  }

  private async fetchCsrfToken(): Promise<string> {
    const response = await this.request("/sap/bc/adt/discovery", {
      accept: "application/xml, */*;q=0.8",
      method: "GET",
      headers: {
        "x-csrf-token": "Fetch"
      }
    });

    const token = response.headers.get("x-csrf-token");
    if (!token) {
      throw new Error("ADT did not return an x-csrf-token for write operation.");
    }

    return token;
  }

  private url(path: string, params?: Readonly<Record<string, string>>): string {
    const url = new URL(path, this.baseUrl);

    for (const [key, value] of Object.entries(params ?? {})) {
      url.searchParams.set(key, value);
    }

    return url.toString();
  }

  private cookieHeader(): string | null {
    if (this.cookies.size === 0) {
      return null;
    }

    return [...this.cookies.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
  }

  private rememberCookies(response: Response): void {
    const headers = response.headers as Headers & { getSetCookie?: () => string[] };
    const setCookies = headers.getSetCookie?.() ?? readSingleSetCookieHeader(headers.get("set-cookie"));

    for (const setCookie of setCookies) {
      const cookie = setCookie.split(";")[0];
      if (!cookie) {
        continue;
      }

      const separatorIndex = cookie.indexOf("=");
      if (separatorIndex <= 0) {
        continue;
      }

      this.cookies.set(cookie.slice(0, separatorIndex), cookie.slice(separatorIndex + 1));
    }
  }
}

function readSingleSetCookieHeader(value: string | null): string[] {
  return value ? [value] : [];
}
