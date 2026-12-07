# Changelog

## 0.1.0 (2026-12-06)

- First release: a forwarding client for the hosted com.extralingo/extralingo MCP server (v3.0.1). All captured tools are answered locally for tools/list, and every tools/call is forwarded upstream over a streamable-HTTP JSON-RPC session (initialize, notifications/initialized, tools/call, honouring the Mcp-Session-Id header when the upstream issues one).
- Tools: `search_language_schools`, `search_destinations`, `get_school_filters`, `get_school`, `list_courses`, `list_starting_dates`, `list_accommodations`, `get_course_details`, `get_accommodation_details`, `calculate_trip_price` — the full captured surface, 10 of 10 tools.
- Upstream results pass through verbatim, including the isError flag; upstream failures surface as `schoolsearch error:` text results.
- One bin serves the CLI (one subcommand per tool, plus `--version`) and the stdio MCP server (`mcp` subcommand). The registry record declares no headers on the remote, so no auth header is ever sent.
