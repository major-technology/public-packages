/**
 * Configuration accepted by `createOntologyClient` / `new OntologyClient(...)`.
 *
 * In a deployed Major app every field has a sensible default sourced from
 * platform-managed env vars and the Next.js request context.
 */
export interface OntologyClientConfig {
  /** Base URL of the Major API. Defaults to `process.env.MAJOR_API_BASE_URL`. */
  baseUrl?: string;
  /**
   * The app's platform token. Defaults to `process.env.MAJOR_JWT_TOKEN`. Sent as
   * `x-major-jwt` when available. Reading an ontology also requires the inbound
   * app-user JWT.
   */
  majorJwtToken?: string;
  /**
   * Returns extra headers for each outbound call. The
   * `@major-tech/ontology-client/next` entry defaults this to lift
   * `x-major-user-jwt` from the current request. Override (e.g. return `{}`)
   * outside a Next.js request scope.
   */
  getHeaders?: () => Promise<Record<string, string>> | Record<string, string>;
  /** Custom fetch implementation. Defaults to `globalThis.fetch`. */
  fetch?: typeof fetch;
  /**
   * Bound ontology id for a generated per-ontology singleton. Used as the
   * default for `describe` and `sqlQuery` when the call omits `ontologyId`, and
   * the only ontology `runAction` and `runQuery` act on.
   */
  ontologyId?: string;
}

/** Request input for `OntologyClient.describe`. */
export interface DescribeOntologyRequest {
  /** Id of the ontology. Optional when the client was constructed with a bound `ontologyId`. */
  ontologyId?: string;
}

/** A property of an ontology object: a typed column, or a link holding the linked object's key. */
export type OntologyProperty =
  | {
      type: "string" | "integer" | "number" | "boolean" | "date" | "timestamp" | "json";
      description?: string;
      required: boolean;
    }
  | { type: "link"; to: string; description?: string; required: boolean };

/** An object of an ontology: one table, keyed by `key`. */
export interface OntologyObject {
  /** The display name ("BOM Components"); SQL uses the object's own name. */
  label?: string;
  description?: string;
  key: string;
  unique: string[][];
  properties: Record<string, OntologyProperty>;
}

/**
 * An action: a route on the ontology's app that changes the source system, then the objects it
 * `modifies`. Each param is typed like a property; a `link` param takes the linked object's key.
 */
export interface OntologyAction {
  description?: string;
  route: string;
  params: Record<string, OntologyProperty>;
  modifies: string[];
}

/** The published `ontology.jsonc`. Mirrors the Major API's `OntologyDefinitionSchema`. */
export interface OntologyDefinition {
  description?: string;
  objects: Record<string, OntologyObject>;
  syncs: Record<string, unknown>;
  actions: Record<string, OntologyAction>;
}

/**
 * Successful response from `OntologyClient.describe`. Each object is a table and each property a
 * column, plus `_synced_at` and `_updated_at`; the descriptions say what each column means.
 */
export interface DescribeOntologyResponse {
  /** Whether the ontology's database is set up: `sqlQuery` answers only once it is `ready`. */
  databaseStatus: "provisioning" | "ready" | "failed";
  /** Null before the ontology's first publish. */
  publishedVersion: number | null;
  definition: OntologyDefinition | null;
  /** Each object's row count; null until the database is ready and published. */
  rowCounts: Record<string, number> | null;
}

/**
 * Request input for `OntologyClient.sqlQuery`: one read-only SQL statement on the ontology's
 * database, with `$1`… params. Put a LIMIT in the SQL: a result too large is refused.
 */
export interface SqlQueryRequest {
  /** Id of the ontology. Optional when the client was constructed with a bound `ontologyId`. */
  ontologyId?: string;
  statement: string;
  params?: unknown[];
  timeoutMs?: number;
}

/** Successful response from `OntologyClient.sqlQuery`: each row as an object of column to value. */
export interface SqlQueryResponse<Row = Record<string, unknown>> {
  rows: Row[];
}

/**
 * Request input for `OntologyClient.runQuery`: a published stored query and its params by name.
 * It answers like `sqlQuery` (`SqlQueryResponse`).
 */
export interface RunQueryRequest {
  /** A key of the definition's `queries`. */
  queryName: string;
  /** The query's params, typed as its definition declares. */
  params?: Record<string, unknown>;
}

/** Request input for `OntologyClient.runAction`: a published action and its params by name. */
export interface RunActionRequest {
  /** A key of the definition's `actions`. */
  actionName: string;
  /** The action's params, typed as its definition declares. */
  params?: Record<string, unknown>;
}

/** What the action's route answered: its HTTP status and body. A non-2xx status is the action refusing. */
export interface RunActionResponse<Body = unknown> {
  status: number;
  body: Body;
}
