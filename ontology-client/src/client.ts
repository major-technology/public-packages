import type {
  OntologyClientConfig,
  DescribeOntologyRequest,
  DescribeOntologyResponse,
  SqlQueryRequest,
  SqlQueryResponse,
  RunActionRequest,
  RunActionResponse,
  RunQueryRequest,
} from "./types";
import {
  OntologyClientError,
  OntologyValidationError,
  OntologyAuthError,
  OntologyNotFoundError,
  OntologyUnavailableError,
} from "./errors";

/**
 * Client for a Major ontology from a deployed app or sandbox preview: its published definition,
 * read-only SQL on its database (as the app's deployer can read), running its stored queries by name,
 * and, from a preview, running its actions as the person previewing.
 *
 * Prefer the `createOntologyClient()` factory — it reads platform-managed env
 * vars and (when imported from `@major-tech/ontology-client/next`) wires up
 * auto-forwarding of the inbound viewer JWT.
 */
export class OntologyClient {
  private readonly baseUrl: string;
  private readonly majorJwtToken: string | undefined;
  private readonly ontologyId: string | undefined;
  private readonly getHeaders: () => Promise<Record<string, string>> | Record<string, string>;
  private readonly fetchImpl: typeof fetch;

  constructor(config: OntologyClientConfig = {}) {
    const baseUrl = config.baseUrl ?? process.env.MAJOR_API_BASE_URL;
    if (!baseUrl) {
      throw new OntologyClientError(
        "OntologyClient: baseUrl is required (set MAJOR_API_BASE_URL or pass baseUrl explicitly).",
      );
    }

    // The JWT is read lazily so generated module-scope singletons can load during
    // `next build` page-data collection (MAJOR_JWT_TOKEN is injected at runtime).
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.majorJwtToken = config.majorJwtToken;
    this.ontologyId = config.ontologyId;
    this.getHeaders = config.getHeaders ?? (() => ({}));
    this.fetchImpl = config.fetch ?? globalThis.fetch;
  }

  /**
   * The ontology's published definition (objects, properties, links and their descriptions) and
   * each object's row count. Each object is a table and each property a column, plus `_synced_at`
   * and `_updated_at`. Read it before writing SQL: the descriptions say what each column means.
   */
  async describe(request: DescribeOntologyRequest = {}): Promise<DescribeOntologyResponse> {
    const ontologyId = this.resolveOntologyId(request.ontologyId, "describe");

    return this.request<DescribeOntologyResponse>(
      "GET",
      `/ontologies/${encodeURIComponent(ontologyId)}/describe`,
      undefined,
    );
  }

  /**
   * Run one read-only SQL statement on the ontology's database, with `$1`… params. Put a LIMIT in
   * the SQL: a result too large is refused. A statement that writes is refused.
   */
  async sqlQuery<Row = Record<string, unknown>>(request: SqlQueryRequest): Promise<SqlQueryResponse<Row>> {
    const ontologyId = this.resolveOntologyId(request.ontologyId, "sqlQuery");

    return this.request<SqlQueryResponse<Row>>("POST", `/ontologies/${encodeURIComponent(ontologyId)}/sql-query`, {
      statement: request.statement,
      params: request.params,
      timeoutMs: request.timeoutMs,
    });
  }

  /**
   * Run one of the ontology's published actions as the person using the app: it changes the source
   * system, then the ontology's rows. From a sandbox preview it acts in the environment the person
   * previewing has chosen. Only a client bound to its ontology (a generated one) runs actions.
   */
  async runAction<Body = unknown>(request: RunActionRequest): Promise<RunActionResponse<Body>> {
    const ontologyId = this.ontologyId;
    if (!ontologyId) {
      throw new OntologyValidationError(
        "OntologyClient.runAction: the client must be bound to an ontology (generate one with `add`).",
      );
    }

    return this.request<RunActionResponse<Body>>(
      "POST",
      `/ontologies/${encodeURIComponent(ontologyId)}/actions/${encodeURIComponent(request.actionName)}`,
      { params: request.params ?? {} },
    );
  }

  /**
   * Run one of the ontology's published stored queries (named, read-only SQL in the definition's
   * `queries`) by name, with its params by name. Only a client bound to its ontology (a generated
   * one) runs stored queries.
   */
  async runQuery<Row = Record<string, unknown>>(request: RunQueryRequest): Promise<SqlQueryResponse<Row>> {
    const ontologyId = this.ontologyId;
    if (!ontologyId) {
      throw new OntologyValidationError(
        "OntologyClient.runQuery: the client must be bound to an ontology (generate one with `add`).",
      );
    }

    return this.request<SqlQueryResponse<Row>>(
      "POST",
      `/ontologies/${encodeURIComponent(ontologyId)}/queries/${encodeURIComponent(request.queryName)}`,
      { params: request.params ?? {} },
    );
  }

  private resolveOntologyId(ontologyId: string | undefined, method: string): string {
    const resolved = ontologyId ?? this.ontologyId;
    if (!resolved) {
      throw new OntologyValidationError(
        `OntologyClient.${method}: ontologyId is required (pass it in the request or bind it on the client).`,
      );
    }

    return resolved;
  }

  private async request<T>(method: string, path: string, body: unknown): Promise<T> {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const majorJwtToken = this.majorJwtToken ?? process.env.MAJOR_JWT_TOKEN;
    if (majorJwtToken) {
      headers["x-major-jwt"] = majorJwtToken;
    }
    Object.assign(headers, await this.getHeaders());

    if (!headers["x-major-jwt"] && !headers["x-major-user-jwt"]) {
      throw new OntologyAuthError(
        "OntologyClient: no credentials (set MAJOR_JWT_TOKEN, or call from a request that carries x-major-user-jwt).",
      );
    }

    let response: Response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new OntologyUnavailableError(`Failed to reach Major API: ${message}`);
    }

    const requestId = response.headers.get("x-request-id") ?? undefined;

    if (response.ok) {
      return (await response.json()) as T;
    }

    const errorMessage = await readErrorMessage(response);
    throw toOntologyError(response.status, errorMessage, requestId);
  }
}

/**
 * Factory equivalent to `new OntologyClient(config)`.
 *
 * In Next.js apps, prefer `createOntologyClient` from
 * `@major-tech/ontology-client/next` — it auto-forwards `x-major-user-jwt` from
 * the inbound request headers.
 */
export function createOntologyClient(config: OntologyClientConfig = {}): OntologyClient {
  return new OntologyClient(config);
}

function toOntologyError(status: number, message: string, requestId?: string): OntologyClientError {
  if (status === 400) {
    return new OntologyValidationError(message, requestId);
  }
  if (status === 401 || status === 403) {
    return new OntologyAuthError(message, status, requestId);
  }
  if (status === 404) {
    return new OntologyNotFoundError(message, requestId);
  }
  return new OntologyUnavailableError(message, status, requestId);
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: unknown; message?: unknown };
    if (typeof data.error === "string") {
      return data.error;
    }
    if (typeof data.message === "string") {
      return data.message;
    }
  } catch {
    // Non-JSON body: fall through to the status text.
  }
  return `HTTP ${response.status} ${response.statusText}`;
}
