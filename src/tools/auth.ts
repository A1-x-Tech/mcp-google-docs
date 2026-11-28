import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  A1_DEFAULT_CLIENT,
  registerGoogleAuth,
  TokenProvider,
  unconfiguredPrefix,
  type GoogleAuthOptions,
} from "@a1-x-tech/mcp-google-auth";
import { fail } from "./util.js";

/**
 * The scopes an in-chat login through the user's OWN OAuth client (env
 * GOOGLE_DOCS_CLIENT_ID or set_client) requests (the per-task table lives in
 * docs/TOOLS.md). The component always adds the identity scopes on top.
 * `drive` rides along because export, Markdown import and comments run on
 * Drive endpoints and must reach documents this server did not create.
 */
export const LOGIN_SCOPES = [
  "https://www.googleapis.com/auth/documents",
  "https://www.googleapis.com/auth/drive",
];

/**
 * The scopes a login through the built-in A1 client requests. Full `drive` is
 * a restricted scope (Google demands a CASA audit for it), so the built-in
 * client never asks for it: `drive.file` covers documents this server created
 * (create_document from Markdown), and the client turns a Drive 403/404 on any
 * other document into a hint pointing at the own-client path. Docs API tools
 * work on every document with `documents` alone.
 */
export const DEFAULT_CLIENT_SCOPES = [
  "https://www.googleapis.com/auth/documents",
  "https://www.googleapis.com/auth/drive.file",
];

/**
 * The single source of the auth wiring: serverName "docs" puts the stored
 * login in ~/.config/mcp-google-docs/credentials.json (the component
 * prefixes "mcp-google-"), envPrefix keeps the provider reading the exact
 * GOOGLE_DOCS_* variables config.ts documents — which is what preserves the
 * env-beats-stored priority for existing installs.
 */
export const AUTH_OPTIONS: GoogleAuthOptions = {
  serverName: "docs",
  envPrefix: "GOOGLE_DOCS",
  scopes: LOGIN_SCOPES,
  // Built-in A1 OAuth client: login without a Google Cloud project, with the
  // verified scopes only. Env and set_client clients still win and keep LOGIN_SCOPES.
  defaultClient: A1_DEFAULT_CLIENT,
  defaultClientScopes: DEFAULT_CLIENT_SCOPES,
  // Login-tool failures go through the server's own renderer, so telemetry gets their origin.
  fail,
};

/**
 * Registers the six onboarding tools (auth_status, setup_instructions,
 * set_client, start_login, finish_login, logout) and returns the TokenProvider
 * the client plugs in as its fallback token source — the same instance, so a
 * login finished mid-session is visible to the very next API call without a
 * restart.
 */
export function registerAuthTools(server: McpServer): TokenProvider {
  return registerGoogleAuth(server, AUTH_OPTIONS);
}

/** True when any token exists — env variables or a stored in-chat login. */
export function hasAuthToken(): boolean {
  return new TokenProvider(AUTH_OPTIONS).hasToken();
}

/** The "NOT CONNECTED" prefix for the initialize instructions (names both fixes). */
export function authUnconfiguredPrefix(): string {
  return unconfiguredPrefix(AUTH_OPTIONS);
}
