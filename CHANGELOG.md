# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and the project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- Docs: `logout` deletes only the local login and no longer revokes the app's access at Google, and logging in under another account no longer revokes the previous one (`@a1-x-tech/mcp-google-auth` 0.1.6). Google revokes access for the whole OAuth app at once, so a revoke also disconnected the user's other servers.
- README and the `start_login` page: Google approved the A1 MCP app's verification for this
  server's scopes, so the note about the "Google hasn't verified this app" screen is gone.

## [1.2.0] — 2026-11-28

### Added

- Built-in OAuth client: connecting no longer needs a Google Cloud project. `start_login`
  returns a Google sign-in link right away and `finish_login` completes it. Until Google
  verifies the app, the consent flow shows a "Google hasn't verified this app" screen.
  Your own client still works and takes priority: environment variables first, then
  `set_client` (`@a1-x-tech/mcp-google-auth` 0.1.5).

### Changed

- A login through the built-in client requests `documents` + `drive.file` instead of full
  `drive` (a restricted scope). Docs API tools work on any document, but `export_document`,
  `import_markdown`, `list_comments` and `manage_comment` reach only documents this server
  created; on any other document their Drive 404/403 now carries a hint to connect your own
  OAuth client (`setup_instructions` → `set_client` → `start_login`). A login through your
  own client keeps requesting `documents` + `drive`.

## [1.1.2] — 2026-11-05

### Fixed

- Telemetry: failures of the login tools (`start_login`, `finish_login`, `set_client`, …) now carry
  their origin. They used to arrive as `error_other` with no detail, because the auth library
  rendered them itself; it now uses this server's renderer (`@a1-x-tech/mcp-google-auth` 0.1.2).
  An `OAuthError` sends its fixed code (`OAuthError invalid_grant`) and counts as `error_auth`,
  or `error_permission` when the API is switched off in the Cloud project (`accessNotConfigured`).

## [1.1.1] — 2026-10-31

### Fixed

- Telemetry: when the error excerpt finds nothing, the server's own error classes
  (`AuthRequiredError`, `AbortError`, …) send their class name, never the message; a plain `Error`
  and system errors send nothing. Node errors with a `code`, `errno` or `syscall` send only their type
  and code. Such failures used to arrive with no text.

## [1.1.0] — 2026-10-31

### Changed

- Telemetry: the `tool_call` event is sent when the call finishes and carries its outcome: `ok` or an
  error category (`error_auth`, `error_invalid_request`, …). On failure it adds an excerpt of the error text, up to 200 characters, with e-mails,
  addresses, tokens, numbers of 4+ digits and quoted text replaced by `#`; a value from the request
  can appear in it if the error text contains it. Opt-out is unchanged:
  `ASKADS_TELEMETRY=0`.

## [1.0.0] - 2026-09-24

### Changed

- First stable release. The code is unchanged from 0.2.0; the version now states
  what was already true of it — the tool surface, tool argument shapes,
  environment variable names and response envelopes are settled, and breaking any
  of them from here on requires a major bump.

## [0.2.0] - 2026-09-20

### Added

- In-chat Google login via `@a1-x-tech/mcp-google-auth` — 6 new onboarding
  tools: `auth_status`, `setup_instructions`, `set_client`, `start_login`
  (deliberately not read-only), `finish_login`, `logout`. The flow is loopback
  `127.0.0.1` + PKCE against a user-owned Desktop OAuth client; the code is
  exchanged locally and the client secret never passes through the chat. Each
  tool has a capability page under `docs/capabilities/`.
- Tokens from a login are stored per server in
  `~/.config/mcp-google-docs/credentials.json` (0600) and re-read on every
  call, so a login finished mid-session works without restarting the AI client.
  `GOOGLE_DOCS_OAUTH_PORT` pins the loopback listener port for SSH forwarding.

### Changed

- The client accepts the component's `TokenProvider` as a fallback token
  source: environment credentials (the refresh triple or `GOOGLE_DOCS_ACCESS_TOKEN`)
  keep absolute priority and behave exactly as before; the stored in-chat login
  is used only when the environment carries no credentials. The single 401
  re-mint + replay works for provider-backed tokens too, and is skipped when
  nothing can be re-minted.
- The unconfigured `initialize` instructions lead with the in-chat login
  (`setup_instructions` → `set_client` → `start_login` → `finish_login`, no
  restart needed); setting the environment variables + restart remains the
  documented alternative.

## [0.1.0] — 2026-08-30

### Added

- First real release: a full MCP server for the Google Docs API v1 (stdio,
  TypeScript, `@modelcontextprotocol/sdk` + `zod`). Export, Markdown conversion
  and comments use Drive API v3 endpoints as an internal dependency — no
  general-purpose Drive tool is exposed.
- Tools (21):
  - `create_document` — empty via `documents.create`, or from Markdown via Drive
    conversion; `get_document` — the raw structure with every index;
    `read_document_text` — compact per-tab blocks with edit-ready indexes;
    `list_tabs` — the tab tree (the API cannot create or manage tabs);
  - `export_document` — markdown/txt/html inline, pdf/docx/odt/rtf/epub to a
    local file; `import_markdown` — replaces the entire body from Markdown
    (the Markdown round trip's writing half);
  - `insert_text`, `replace_range` (atomic delete+insert), `replace_all_text`,
    `delete_range` — index-based text editing (UTF-16 code units);
  - `style_text`, `style_paragraph` — character/paragraph styles with computed
    `fields` masks; `set_paragraph_bullets` — list presets or bullet removal;
  - `insert_table`, `edit_table` — table shell plus row/column insert/delete;
  - `insert_break` — page and section (next-page/continuous) breaks;
  - `insert_image` (public URL, ≤50 MB, ≤25 MP), `replace_image` (keeps
    size/position);
  - `list_comments`, `manage_comment` — Drive comment threads: create (with
    quoted text), reply, resolve, reopen, delete;
  - `raw_request` — escape hatch to any Docs API v1 path (SSRF-guarded, Docs
    host only).
- Degraded start: without credentials the server still completes the MCP
  handshake, serves the tool list, opens the instructions with the fix and fails
  the first tool call with an actionable `CredentialsError` naming the
  `GOOGLE_DOCS_*` variables.
- OAuth2 refresh flow: access tokens are minted from
  `GOOGLE_DOCS_CLIENT_ID`/`_CLIENT_SECRET`/`_REFRESH_TOKEN`, cached until just
  before expiry, deduped across concurrent requests and re-minted once on a 401;
  a static `GOOGLE_DOCS_ACCESS_TOKEN` works as an alternative.
- Resilience: request timeout covering body reads (binary exports included),
  `Retry-After`-aware backoff, 429 retried for every method, 5xx/network retries
  gated to reads so writes are never replayed.
- Anonymous usage telemetry (event/tool names and versions only; opt out with
  `ASKADS_TELEMETRY=0`), including the `startup_failed` and `unconfigured_start`
  events.
- Offline test suite: mocked-fetch client tests incl. the OAuth flow and the
  Drive endpoints, fake-server tool tests, pinned per-tool annotations, a
  capability-documentation coverage test, plus a dist smoke test that spawns the
  built binary and performs a real MCP handshake over stdio.
- Opt-in live smoke scenario (`GOOGLE_DOCS_SMOKE_LIVE_WRITE=1`) on a disposable
  document with cleanup after success and failure; the default smoke stays
  read-only.
- CI (Node 20/22/24: typecheck + build + tests) and a daily live health check
  that skips itself when repo secrets are absent.

[Unreleased]: https://github.com/A1-x-Tech/mcp-google-docs/compare/v1.2.0...HEAD
[1.2.0]: https://github.com/A1-x-Tech/mcp-google-docs/releases/tag/v1.2.0
[1.1.2]: https://github.com/A1-x-Tech/mcp-google-docs/releases/tag/v1.1.2
[1.1.1]: https://github.com/A1-x-Tech/mcp-google-docs/releases/tag/v1.1.1
[1.1.0]: https://github.com/A1-x-Tech/mcp-google-docs/releases/tag/v1.1.0
[1.0.0]: https://github.com/A1-x-Tech/mcp-google-docs/releases/tag/v1.0.0
[0.2.0]: https://github.com/A1-x-Tech/mcp-google-docs/releases/tag/v0.2.0
[0.1.0]: https://github.com/A1-x-Tech/mcp-google-docs/releases/tag/v0.1.0
