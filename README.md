# schoolsearch

Search language schools and courses abroad with live prices, dates, accommodations and trip quotes. schoolsearch is a local forwarding client for the hosted MCP service at www.extralingo.com: it answers `tools/list` on your own machine from the captured tool definitions and forwards every call to the service, returning the answers exactly as they come back.

## The tools

- **`search_language_schools`** — Search and rank language schools.
- **`search_destinations`** — Search cities, countries, and school names.
- **`get_school_filters`** — Valid filter values for search_language_schools (languages, countries, cities, course types, and other facets).
- **`get_school`** — School briefing: profile, cancellation policy, reviews, image URLs, bookings_live flag, and optional hero image for chat UI. Required: `school_id`.
- **`list_courses`** — Live course catalogue for a bookings_live school (course ids, weeks, prices). Required: `school_id`.
- **`list_starting_dates`** — Allowed course start dates (typically Mondays) for a school. Required: `school_id`.
- **`list_accommodations`** — Accommodation groups for a school. Required: `school_id`.
- **`get_course_details`** — Details for one course id from list_courses (pricing rows, supplements, metadata). Required: `course_id`, `school_id`.
- **`get_accommodation_details`** — One group from list_accommodations (group_id): type, room_types, meal/board options, distance, amenities, age and min-stay rules, and week prices for startDate and currency. Required: `group_id`.
- **`calculate_trip_price`** — Live checkout quote for a configuration.

## Install and run

As an MCP server via npm:

```bash
npx -y @reneturcios/schoolsearch mcp
```

MCP client configuration:

```json
{
  "mcpServers": {
    "schoolsearch": {
      "command": "npx",
      "args": ["-y", "@reneturcios/schoolsearch", "mcp"]
    }
  }
}
```

As a container:

```bash
docker run -i ghcr.io/cloudcorprecords/schoolsearch
docker run --rm ghcr.io/cloudcorprecords/schoolsearch search_language_schools '<json-args>'
```

## CLI

One binary serves both the command line and the MCP server. Each tool is a subcommand taking a single JSON string with that tool's arguments:

```bash
schoolsearch search_language_schools '{}'
schoolsearch search_destinations '{}'
schoolsearch --version
```

Exit codes: `0` when the forwarded call succeeds, `1` when the upstream result is an error, and `2` for usage problems such as an unknown subcommand or a malformed JSON argument.

## Configuration

- `SCHOOLSEARCH_MCP_URL` — Overrides the upstream endpoint. The default is the pinned hosted endpoint, `https://www.extralingo.com/mcp`. (The override variable is a reconstruction added by this rebuild.)

The upstream registry record declares no headers on its remote, so schoolsearch sends no authentication header of any kind — the calls are keyless.

Upstream failures — a JSON-RPC error from the service, a non-2xx response, an unreadable body, or a request that fails outright — are reported to the caller as an error result whose text starts with `schoolsearch error:`.

## How forwarding works

The first forwarded call opens a session: an `initialize` request (protocol version `2025-03-26`), followed by a `notifications/initialized` notification, then the `tools/call` itself. If the service answers the initialize request with an `Mcp-Session-Id` header, that value is carried on every later request, and the open session is reused for the rest of the process. Replies are accepted either as plain JSON or as server-sent events. Successful results pass through verbatim, including any `isError` flag and any extra fields the service includes. The full captured surface is 10 tools.

## Development

```bash
npm install
npm run build   # tsc -> dist/ (dist/cli.js is the bin)
npm test        # tsx --test test/*.test.ts — stubbed upstream, no network
npm run dev     # run the CLI from source
```

The test suite checks the served tool list against the captured fixture, exercises the session handshake and its reuse, asserts that no `Authorization` header is sent under any environment, and verifies that arguments go upstream untouched and results come back untouched.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Rene Turcios.
