/**
 * banora-sdk — BANORA Global Moderation Network API client.
 *
 * Management happens through this API (with an API key created by an
 * organization admin), not through the BANORA website. The website is
 * end-user only: check your status and appeal.
 *
 * @example
 * const banora = new BanoraClient({ apiKey: process.env.BANORA_API_KEY });
 * const result = await banora.integrations.lookup("minecraft", playerUuid);
 * if (result.banned) { /* kick player *\/ }
 */

export type Platform = "minecraft" | "discord";

export interface Sanction {
  kind: "ban" | "blacklist";
  id: string;
  category: string;
  reason: string;
  organizationName: string | null;
  createdAt: string;
  expiresAt: string | null;
}

export interface LookupResult {
  identity: { platform: Platform; platformUserId: string; username: string | null };
  bans: Sanction[];
  blacklists: Sanction[];
  banned: boolean;
  blacklisted: boolean;
}

export interface ReportInput {
  source: "minecraft" | "discord" | "api";
  platform: Platform;
  platformUserId: string;
  username?: string;
  externalRef?: string;
  category: string;
  summary: string;
}

export class BanoraApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
    this.name = "BanoraApiError";
  }
}

export interface BanoraClientOptions {
  /** Organization API key (`bna_...`) with the needed scopes. */
  apiKey: string;
  /** Base URL of the BANORA server. Default: https://api.banora.gg */
  baseUrl?: string;
  /** Injectable fetch (tests/custom agents). Defaults to global fetch. */
  fetchImpl?: typeof fetch;
}

export class BanoraClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(opts: BanoraClientOptions) {
    this.apiKey = opts.apiKey;
    this.baseUrl = (opts.baseUrl ?? "https://api.banora.gg").replace(/\/$/, "");
    this.fetchImpl = opts.fetchImpl ?? fetch;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
    const body = await res.json().catch(() => ({})) as { error?: { code?: string; message?: string } };
    if (!res.ok) throw new BanoraApiError(res.status, body.error?.code ?? "ERROR", body.error?.message ?? `BANORA request failed (${res.status})`);
    return body as T;
  }

  /** Global moderation lookup (scope: lookup:read). Returns null when no record exists. */
  async lookup(platform: Platform, identifier: string): Promise<LookupResult | null> {
    try {
      return await this.request<LookupResult>(`/v1/integrations/lookup?platform=${platform}&identifier=${encodeURIComponent(identifier)}`);
    } catch (e) {
      if (e instanceof BanoraApiError && e.status === 404) return null;
      throw e;
    }
  }

  /** Submit a hidden report for local + BANORA review (scope: reports:create). */
  async submitReport(report: ReportInput): Promise<{ report: { id: string; status: string } }> {
    return this.request("/v1/integrations/reports", { method: "POST", body: JSON.stringify(report) });
  }

  /** Deny-list convenience: true when the identity has any active ban/blacklist. */
  async isSanctioned(platform: Platform, identifier: string): Promise<boolean> {
    const r = await this.lookup(platform, identifier);
    return Boolean(r && (r.banned || r.blacklisted));
  }
}

export default BanoraClient;
