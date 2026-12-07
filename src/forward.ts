/**
 * schoolsearch core: a forwarding client for the hosted
 * MCP server at https://www.extralingo.com/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://www.extralingo.com/mcp
 * and may be replaced with the SCHOOLSEARCH_MCP_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `schoolsearch error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://www.extralingo.com/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/extralingo-tools.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "description": "Search and rank language schools. Returns school_id, url, indicative from-price, and reviews. Prices are not a booking quote; call calculate_trip_price before quoting a total.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "query": {
          "type": "string",
          "description": "Free-text search (school name, city, or keyword). Empty returns popular matches for the other filters.",
          "examples": [
            "Barcelona intensive Spanish"
          ]
        },
        "language": {
          "type": "string",
          "description": "Language slug filter from get_school_filters (e.g. spanish, english).",
          "examples": [
            "spanish"
          ]
        },
        "country": {
          "type": "string",
          "description": "Country slug or name filter from get_school_filters."
        },
        "city": {
          "type": "string",
          "description": "Single city slug filter. Prefer cities[] for multiple."
        },
        "cities": {
          "type": "array",
          "description": "City slug filters from get_school_filters.",
          "items": {
            "type": "string",
            "description": "City slug."
          }
        },
        "course_type": {
          "type": "string",
          "description": "Course type slug from get_school_filters (e.g. intensive, private)."
        },
        "limit": {
          "type": "integer",
          "minimum": 1,
          "maximum": 20,
          "default": 5,
          "description": "Maximum schools to return (1–20)."
        },
        "locale": {
          "type": "string",
          "enum": [
            "en",
            "nl",
            "da",
            "sv"
          ],
          "description": "Response language and site context. One of en, nl, da, sv.",
          "examples": [
            "en",
            "nl",
            "da",
            "sv"
          ]
        }
      },
      "additionalProperties": true
    },
    "name": "search_language_schools"
  },
  {
    "description": "Search cities, countries, and school names. Use before search_language_schools to resolve place names to slugs.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "query": {
          "type": "string",
          "description": "Destination or school name prefix. Empty returns popular destinations."
        },
        "language": {
          "type": "string",
          "description": "Optional language slug to restrict destinations (e.g. spanish)."
        },
        "limit": {
          "type": "integer",
          "minimum": 1,
          "maximum": 20,
          "default": 8,
          "description": "Maximum results (1–20)."
        },
        "locale": {
          "type": "string",
          "enum": [
            "en",
            "nl",
            "da",
            "sv"
          ],
          "description": "Response language and site context. One of en, nl, da, sv.",
          "examples": [
            "en",
            "nl",
            "da",
            "sv"
          ]
        }
      },
      "additionalProperties": true
    },
    "name": "search_destinations"
  },
  {
    "description": "Valid filter values for search_language_schools (languages, countries, cities, course types, and other facets).",
    "inputSchema": {
      "type": "object",
      "properties": {
        "locale": {
          "type": "string",
          "enum": [
            "en",
            "nl",
            "da",
            "sv"
          ],
          "description": "Response language and site context. One of en, nl, da, sv.",
          "examples": [
            "en",
            "nl",
            "da",
            "sv"
          ]
        }
      },
      "additionalProperties": true
    },
    "name": "get_school_filters"
  },
  {
    "description": "School briefing: profile, cancellation policy, reviews, image URLs, bookings_live flag, and optional hero image for chat UI. Requires school_id from search_language_schools.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "school_id": {
          "type": "integer",
          "description": "Craft CMS school entry id from search_language_schools hits (field school_id). Not the CRM UUID.",
          "examples": [
            12345
          ]
        },
        "locale": {
          "type": "string",
          "enum": [
            "en",
            "nl",
            "da",
            "sv"
          ],
          "description": "Response language and site context. One of en, nl, da, sv.",
          "examples": [
            "en",
            "nl",
            "da",
            "sv"
          ]
        },
        "include_hero_image": {
          "type": "boolean",
          "default": true,
          "description": "When true, structuredContent may include a compressed JPEG in MCP image content; hero_image is stripped from structuredContent after attach."
        }
      },
      "additionalProperties": true,
      "required": [
        "school_id"
      ]
    },
    "name": "get_school"
  },
  {
    "description": "Live course catalogue for a bookings_live school (course ids, weeks, prices). Use returned course ids inside save_trip configuration.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "school_id": {
          "type": "integer",
          "description": "Craft CMS school entry id from search_language_schools hits (field school_id). Not the CRM UUID.",
          "examples": [
            12345
          ]
        },
        "startDate": {
          "type": "string",
          "description": "Course start calendar date (YYYY-MM-DD). Typically a Monday from list_starting_dates.",
          "examples": [
            "2026-09-07"
          ]
        },
        "currency": {
          "type": "string",
          "default": "EUR",
          "description": "ISO 4217 currency for prices in this call. Usually EUR.",
          "examples": [
            "EUR"
          ]
        },
        "locale": {
          "type": "string",
          "enum": [
            "en",
            "nl",
            "da",
            "sv"
          ],
          "description": "Response language and site context. One of en, nl, da, sv.",
          "examples": [
            "en",
            "nl",
            "da",
            "sv"
          ]
        },
        "country_code": {
          "type": "string",
          "description": "Visitor country ISO 3166-1 alpha-2 (e.g. NL). Affects fee display where applicable.",
          "examples": [
            "NL",
            "DE"
          ]
        }
      },
      "additionalProperties": true,
      "required": [
        "school_id"
      ]
    },
    "name": "list_courses"
  },
  {
    "description": "Allowed course start dates (typically Mondays) for a school. Use startDate values in list_courses and configuration.startDate.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "school_id": {
          "type": "integer",
          "description": "Craft CMS school entry id from search_language_schools hits (field school_id). Not the CRM UUID.",
          "examples": [
            12345
          ]
        },
        "locale": {
          "type": "string",
          "enum": [
            "en",
            "nl",
            "da",
            "sv"
          ],
          "description": "Response language and site context. One of en, nl, da, sv.",
          "examples": [
            "en",
            "nl",
            "da",
            "sv"
          ]
        }
      },
      "additionalProperties": true,
      "required": [
        "school_id"
      ]
    },
    "name": "list_starting_dates"
  },
  {
    "description": "Accommodation groups for a school. Use group ids in save_trip configuration (accommodationGroupId).",
    "inputSchema": {
      "type": "object",
      "properties": {
        "school_id": {
          "type": "integer",
          "description": "Craft CMS school entry id from search_language_schools hits (field school_id). Not the CRM UUID.",
          "examples": [
            12345
          ]
        },
        "startDate": {
          "type": "string",
          "description": "Course start calendar date (YYYY-MM-DD). Typically a Monday from list_starting_dates.",
          "examples": [
            "2026-09-07"
          ]
        },
        "currency": {
          "type": "string",
          "default": "EUR",
          "description": "ISO 4217 currency for prices in this call. Usually EUR.",
          "examples": [
            "EUR"
          ]
        },
        "locale": {
          "type": "string",
          "enum": [
            "en",
            "nl",
            "da",
            "sv"
          ],
          "description": "Response language and site context. One of en, nl, da, sv.",
          "examples": [
            "en",
            "nl",
            "da",
            "sv"
          ]
        },
        "country_code": {
          "type": "string",
          "description": "Visitor country ISO 3166-1 alpha-2 (e.g. NL). Affects fee display where applicable.",
          "examples": [
            "NL",
            "DE"
          ]
        }
      },
      "additionalProperties": true,
      "required": [
        "school_id"
      ]
    },
    "name": "list_accommodations"
  },
  {
    "description": "Details for one course id from list_courses (pricing rows, supplements, metadata).",
    "inputSchema": {
      "type": "object",
      "properties": {
        "course_id": {
          "type": "string",
          "description": "Course product id from list_courses."
        },
        "school_id": {
          "type": "integer",
          "description": "Craft CMS school entry id from search_language_schools hits (field school_id). Not the CRM UUID.",
          "examples": [
            12345
          ]
        },
        "startDate": {
          "type": "string",
          "description": "Course start calendar date (YYYY-MM-DD). Typically a Monday from list_starting_dates.",
          "examples": [
            "2026-09-07"
          ]
        },
        "currency": {
          "type": "string",
          "default": "EUR",
          "description": "ISO 4217 currency for prices in this call. Usually EUR.",
          "examples": [
            "EUR"
          ]
        },
        "locale": {
          "type": "string",
          "enum": [
            "en",
            "nl",
            "da",
            "sv"
          ],
          "description": "Response language and site context. One of en, nl, da, sv.",
          "examples": [
            "en",
            "nl",
            "da",
            "sv"
          ]
        }
      },
      "additionalProperties": true,
      "required": [
        "course_id",
        "school_id"
      ]
    },
    "name": "get_course_details"
  },
  {
    "description": "One group from list_accommodations (group_id): type, room_types, meal/board options, distance, amenities, age and min-stay rules, and week prices for startDate and currency. Use after list_accommodations, before save_trip or calculate_trip_price, or to answer questions about one option. Week prices are indicative; call calculate_trip_price for a checkout total.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "group_id": {
          "type": "string",
          "description": "Accommodation group id from list_accommodations."
        },
        "startDate": {
          "type": "string",
          "description": "Course start calendar date (YYYY-MM-DD). Typically a Monday from list_starting_dates.",
          "examples": [
            "2026-09-07"
          ]
        },
        "currency": {
          "type": "string",
          "default": "EUR",
          "description": "ISO 4217 currency for prices in this call. Usually EUR.",
          "examples": [
            "EUR"
          ]
        },
        "locale": {
          "type": "string",
          "enum": [
            "en",
            "nl",
            "da",
            "sv"
          ],
          "description": "Response language and site context. One of en, nl, da, sv.",
          "examples": [
            "en",
            "nl",
            "da",
            "sv"
          ]
        }
      },
      "additionalProperties": true,
      "required": [
        "group_id"
      ]
    },
    "name": "get_accommodation_details"
  },
  {
    "description": "Live checkout quote for a configuration. Not a booking. Call before create_booking and before telling the student a final price.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "school_id": {
          "type": "integer",
          "description": "Craft CMS school entry id from search_language_schools hits (field school_id). Not the CRM UUID.",
          "examples": [
            12345
          ]
        },
        "trip_id": {
          "type": "string",
          "description": "Optional saved trip id; when set, the quote may be stored on that trip."
        },
        "configuration": {
          "type": "object",
          "description": "Same shape as the Extralingo school-page configurator: startDate (YYYY-MM-DD), students[] with courseId, weeks, optional accommodationGroupId, mealType, extras.",
          "additionalProperties": true,
          "properties": {
            "startDate": {
              "type": "string",
              "description": "Course start calendar date (YYYY-MM-DD). Typically a Monday from list_starting_dates.",
              "examples": [
                "2026-09-07"
              ]
            },
            "students": {
              "type": "array",
              "description": "One object per traveller. courseId comes from list_courses.",
              "items": {
                "type": "object",
                "additionalProperties": true,
                "properties": {
                  "courseId": {
                    "type": "string",
                    "description": "Course product id from list_courses for this school."
                  },
                  "weeks": {
                    "type": "integer",
                    "minimum": 1,
                    "description": "Course duration in weeks."
                  }
                }
              }
            },
            "accommodationGroupId": {
              "type": "string",
              "description": "Accommodation group id from list_accommodations (optional)."
            },
            "mealType": {
              "type": "string",
              "description": "Meal plan key when accommodation is selected."
            }
          }
        },
        "currency": {
          "type": "string",
          "default": "EUR",
          "description": "ISO 4217 currency for prices in this call. Usually EUR.",
          "examples": [
            "EUR"
          ]
        },
        "locale": {
          "type": "string",
          "enum": [
            "en",
            "nl",
            "da",
            "sv"
          ],
          "description": "Response language and site context. One of en, nl, da, sv.",
          "examples": [
            "en",
            "nl",
            "da",
            "sv"
          ]
        },
        "discountCode": {
          "type": "string",
          "description": "Optional promotion or discount code."
        },
        "country_code": {
          "type": "string",
          "description": "Visitor country ISO 3166-1 alpha-2 (e.g. NL). Affects fee display where applicable.",
          "examples": [
            "NL",
            "DE"
          ]
        }
      },
      "additionalProperties": true
    },
    "name": "calculate_trip_price"
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `schoolsearch error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class SchoolsearchClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).SCHOOLSEARCH_MCP_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "schoolsearch", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: args ?? {} },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): SchoolsearchClient {
  return new SchoolsearchClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new SchoolsearchClient(deps).callTool(name, args);
}
