export type Task =
  | 'ReCaptchaV3Task'
  | 'ReCaptchaV3TaskProxyLess'
  | 'ReCaptchaV3EnterpriseTask'
  | 'ReCaptchaV3EnterpriseTaskProxyLess'
  | 'ReCaptchaV2Task'
  | 'ReCaptchaV2TaskProxyLess'
  // These two shipped in the API's RECAPTCHA_V2_TASKS and were never copied here, so a
  // TypeScript caller could not name them. Added 2026-12-10.
  | 'ReCaptchaV2EnterpriseTask'
  | 'ReCaptchaV2EnterpriseTaskProxyLess'
  | 'TicketmasterTmptTask'
  /** Same solve and exchange as TicketmasterTmptTask, then proves the cookie against your
   *  own url and re-solves on our egress if the edge refuses it. Billed as its own SKU. */
  | 'TicketmasterTmptTaskEnterprise'
  | 'KasadaLogin'
  | 'KasadaReload'
  | 'EvaluateTask';

/** The submit-and-poll budget shared by every async method. */
export interface AsyncWaitOptions {
  /** Whole budget for the submit plus every poll. Defaults to 120000 (120s). */
  deadlineMs?: number;
  /** Gap between polls of `/v2/solve/{id}`. Defaults to 5000 (5s). */
  pollIntervalMs?: number;
  /**
   * Cancels the solve. Fired mid-request or during a poll wait it rejects with a `KagedCapError`
   * coded `'aborted'`; fired during a retry backoff, with one coded `'canceled'`.
   */
  signal?: AbortSignal;
}

/** Inputs to `solveDeprecated`, the legacy synchronous solve. */
export interface SolveDeprecatedParams {
  sitekey: string;
  url: string;
  /** reCAPTCHA action. Optional: omit it for a no-action solve. Ignored for v2. */
  action?: string;
  task?: Task;
  /** reCAPTCHA version: 'v3' (default) or 'v2' (invisible). Ignored if `task` is set. */
  version?: 'v2' | 'v3';
  enterprise?: boolean;
  proxy?: string;
  /** Browser UA the token embeds. Omit it and `DEFAULT_USER_AGENT` is sent instead. */
  userAgent?: string;
  device?: 'desktop' | 'mobile';
  enhanced?: boolean;
  secretKey?: string;
  /**
   * Sent as `Idempotency-Key` on the request and on any resend of it; generated per call (a
   * UUIDv4) when omitted. On the synchronous `/solve` only a request that never reached the
   * gateway — a transport error, an edge-made bare 429/502/503/504 — is resent under it.
   */
  idempotencyKey?: string;
  /** Cancels the in-flight request (`KagedCapError` coded `'aborted'`) or a retry wait (coded `'canceled'`). */
  signal?: AbortSignal;
}

/** Inputs to `solve` / `submitSolve` — the same solve fields, plus the budget it polls within. */
export interface SolveParams extends SolveDeprecatedParams, AsyncWaitOptions {
  /** https URL, publicly resolvable — the gateway POSTs the finished solve to it as well. */
  callback_url?: string;
  /**
   * Sent as `Idempotency-Key` on the submit and on every retry of it. Omit it and the SDK
   * generates a UUIDv4 per call; a failed call carries it as `KagedCapError.idempotencyKey`.
   */
  idempotencyKey?: string;
}

/**
 * A finished solve as `/v2/solve/{id}` reports it. `solve` resolves only on `status: 'done'` with
 * the result still attached — a 'done' poll that arrives after the gateway cleared it throws
 * `result_expired` instead. `token` is present for reCAPTCHA/tmpt; evaluate additionally carries
 * `decision` (and may have an empty token on a challenge); `score`/`verification` are reCAPTCHA-only.
 */
export interface SolveResult {
  id: string;
  status: 'done';
  /** True alongside `status: 'done'`. `status` is the completion test; this only mirrors it. */
  success: boolean;
  token: string;
  /** Echoed by the poll; the task the solve ran as. */
  task?: string;
  /** reCAPTCHA only; absent/null otherwise. */
  score?: number | null;
  /** reCAPTCHA only; absent/null otherwise. */
  verification?: unknown | null;
  /** evaluate only: 'allow' | 'challenge' | 'block'. */
  decision?: string;
  /** Absent or null when the gateway didn't record it — never require it. */
  solve_ms?: number | null;
  /** Absent or null when the gateway didn't record it — never require it. */
  elapsed_ms?: number | null;
  created_at?: string;
  completed_at?: string;
  /** Present only when the solve carried a `callback_url`. */
  callback?: { delivered: boolean; attempts: number };
}

/** The `/v2/solve` acknowledgement from `submitSolve` — the job id to poll with `getSolve`. */
export interface Submission {
  success: boolean;
  id: string;
  status: string;
}

/**
 * One `getSolve` poll. The envelope (id, status, error, timings) is always present; which result
 * fields are set depends on the task family and whether the ~5-minute sweep has cleared them.
 */
export interface Job {
  id: string;
  status: 'running' | 'done' | 'failed';
  success: boolean;
  error?: string;
  token?: string;
  task?: string;
  score?: number | null;
  verification?: unknown | null;
  decision?: string;
  site?: string;
  headers?: Record<string, string>;
  x_kpsdk_ct?: string;
  x_kpsdk_cd?: string;
  x_kpsdk_v?: string;
  x_kpsdk_h?: string;
  kpsdk_st?: number | null;
  hash?: string;
  reload?: boolean;
  user_agent?: string;
  solve_ms?: number | null;
  elapsed_ms?: number | null;
  created_at?: string;
  completed_at?: string;
  callback?: { delivered: boolean; attempts: number };
}

/** Result of the legacy synchronous `/solve` call. */
export interface SolveDeprecatedResult {
  success: boolean;
  token: string;
  task: string;
  score: number | null;
  verification: unknown | null;
}

/** Inputs to start a Kasada session (KasadaLogin). Posts to the synchronous `/solve`. */
export interface KasadaLoginParams {
  /** Proxy — required; the Kasada token is IP-bound. */
  proxy: string;
  /** Kasada site flow, e.g. 'ticketmaster'. Defaults server-side. */
  site?: string;
  /** Optional informational page URL. */
  url?: string;
  /** Cancels the in-flight `/solve` request (`KagedCapError` coded `'aborted'`) or a retry wait (coded `'canceled'`). */
  signal?: AbortSignal;
  /** Sent as `Idempotency-Key` and replayed on a resend; a UUIDv4 is generated per call when omitted. */
  idempotencyKey?: string;
}

/** Inputs to refresh a Kasada session (KasadaReload). */
export interface KasadaReloadParams {
  kpsdk_st: number;
  /** Session PoW hash (sessionHash) from the prior KasadaLogin — required; the cd seed embeds it. */
  hash?: string;
  /** Session token from the prior KasadaLogin — required; its leading chars seed the cd. */
  x_kpsdk_ct?: string;
  x_kpsdk_v?: string;
  x_kpsdk_h?: string;
  site?: string;
}

/** Kasada solve result — no `token`; replay `headers` and the `x_kpsdk_*` values. */
export interface KasadaResult {
  success: boolean;
  task: string;
  site: string;
  headers: Record<string, string>;
  x_kpsdk_ct: string;
  x_kpsdk_cd: string;
  x_kpsdk_v: string;
  x_kpsdk_h: string;
  kpsdk_st: number | null;
  /** Session PoW hash (sessionHash) — pass back to kasadaReload to refresh the cd. */
  hash: string;
  /** Kasada's trust verdict: true = high-trust token. */
  reload: boolean;
  user_agent: string;
}

/** Inputs for a Ticketmaster EPSF evaluate (EvaluateTask). */
export interface EvaluateParams extends AsyncWaitOptions {
  /** Ticketmaster page URL — its host picks the flow: `auth.*` → verify_phone, else join_queue. */
  url: string;
  /** Proxy — required; the verdict is IP-bound. */
  proxy: string;
  /** Overrides the host-based flow. Omit it to keep that default. */
  action?: 'verify_phone' | 'join_queue';
  /** verify_phone only. Include the country prefix, e.g. '+12025550123'. */
  phone_number?: string;
  /** join_queue only. */
  queueId?: string;
  /** join_queue only. */
  eventId?: string;
  /**
   * Selects the solver's device profile, not just a header. Sent as `DEFAULT_USER_AGENT` only
   * on the `kasada: false` path — whenever Kasada is on, omitting this is what lets the
   * harvester's own identity through. See {@link EvaluateParams.kasada}.
   */
  userAgent?: string;
  /**
   * Whether to present a Kasada token on the EPSF post. **On when omitted** — the endpoint
   * sits behind Kasada, so a token is the normal path. The harvest is run for you and billed
   * to us, not to your account: you pay for the evaluate alone.
   *
   * Omitted and `true` are not the same, and the difference is what happens when the harvest
   * fails:
   * - omitted — on, and a failed harvest falls back to a tokenless solve with a note, so
   *   turning it on cannot make a solve that would have worked fail.
   * - `true` — on, and a failed harvest fails the solve. Use it when a tokenless result is
   *   worthless to you: a solve that quietly omitted the token bills as a pass and is then
   *   refused by APS, where the cause is invisible.
   * - `false` — off, for a ~3s evaluate instead of a token.
   *
   * Whenever it is on it TAKES OVER the browser identity unless you pin `userAgent`: the
   * harvester picks its own browser and the solver builds the reCAPTCHA to match, so the token
   * and the fingerprint presenting it are earned by the same machine. A Kasada token replayed
   * under a different UA than harvested it is the self-contradiction the check looks for.
   *
   * Much slower. Measured over 48h to 2026-12-03: a harvest is p50 ~16s and p95 ~55s against a
   * ~3s evaluate, and 62.8% succeeded. The gateway's own 55s dispatch budget is the ceiling,
   * so a larger `deadlineMs` does not rescue a slow harvest.
   */
  kasada?: boolean;
  /** Sent as `Idempotency-Key` on the submit and every retry of it; generated per call when omitted. */
  idempotencyKey?: string;
}

/** Evaluate result — `token` is the EPSF allow token to replay on the next APS step. */
export interface EvaluateResult {
  success: boolean;
  task: string;
  token: string;
  decision: 'allow' | 'challenge' | 'block';
}

/**
 * A solve package on the calling API key: a fixed number of solves of one type per period.
 * Solves of that type on this key draw from it instead of balance.
 */
export interface Subscription {
  id: string;
  /** Package name, e.g. "v3 Enterprise · 50k / week". */
  package: string;
  /** Billing SKU it covers, e.g. "v3_enterprise". */
  sku: string;
  period: 'week' | 'month';
  status: 'active' | 'canceling' | 'past_due';
  quota: number;
  used: number;
  remaining: number;
  period_start: string | null;
  period_end: string | null;
  /** When the next period starts and `used` resets. Null when canceling or past due. */
  renews_at: string | null;
  /** When the package ends after a cancel. Null otherwise. */
  expires_at: string | null;
}

export interface Balance {
  amount_micros: string;
  held_micros: string;
  available_micros: string;
  display: string;
  /** Solve packages on the key that made the call; empty when it has none. */
  subscriptions?: Subscription[];
}

/**
 * How transient failures — HTTP 429, 500, 502, 503, 504 and transport errors — are retried.
 * Every field is optional; the defaults are `DEFAULT_RETRY`. A zero, negative or non-numeric
 * value means the default, and no wait is ever shorter than 50ms whatever is configured.
 */
export interface RetryOptions {
  /** `false` switches retries off, the same as passing `retry: false`. */
  enabled?: boolean;
  /** Attempts per request (the submit, or one poll), the first try included. Default `Infinity`: until the deadline runs out. */
  maxAttempts?: number;
  /** First backoff; doubles on each retry. Default 250; floored at 50. */
  initialBackoffMs?: number;
  /** Ceiling for the doubling backoff. Default 5000. The actual wait is random in [50, backoff]. */
  maxBackoffMs?: number;
  /** Longest wait a `Retry-After` header can ask for. Default 10000; floored at 50. */
  maxRetryAfterMs?: number;
}

export interface ClientOptions {
  baseUrl?: string;
  /** Per-request timeout, and the whole budget (retries included) for calls that have no deadline of their own. Default 120000. */
  timeoutMs?: number;
  fetch?: typeof fetch;
  /** Transient-failure retry policy; on by default. `false` disables it. */
  retry?: false | RetryOptions;
}

export class KagedCapError extends Error {
  /**
   * HTTP status, or 0 for a failure raised client-side: `timeout`, `aborted`, `canceled` (the
   * signal fired during a retry backoff), `result_expired`, `network_error`.
   */
  status: number;
  /**
   * The gateway's error code, or `'error'` for a response that carried no JSON envelope (a bare
   * page from the edge in front of the API).
   */
  code: string;
  /** `request_id` off the gateway's error envelope, when it sent one. Quote it to support. */
  requestId?: string;
  /** The `Idempotency-Key` the failed request went out under — the gateway may still hold its job. */
  idempotencyKey?: string;
  /**
   * Set when the retry policy gave up: every request the call sent in all — the submit, each
   * poll and each retry — from the call's start to the final failure.
   */
  attempts?: number;
  /** Set alongside `attempts`: wall time from the call's start to the final failure. */
  elapsedMs?: number;
  /** The last response's `Retry-After` in milliseconds when it sent a valid one; never negative, capped at 24h. */
  retryAfterMs?: number;
}

export class KagedCapClient {
  constructor(apiKey: string, opts?: ClientOptions);
  /** Submits to `/v2/solve` and polls `/v2/solve/{id}` until it finishes, within `deadlineMs`. Rejects a Kasada task — use `kasadaLogin`/`kasadaReload`. */
  solve(params: SolveParams): Promise<SolveResult>;
  /** Submit a solve to `/v2/solve` and resolve with the job id, without waiting. Pair with `getSolve`. */
  submitSolve(params: SolveParams): Promise<Submission>;
  /** Fetch one job's current state from `/v2/solve/{id}`. */
  getSolve(id: string, opts?: { signal?: AbortSignal; timeoutMs?: number }): Promise<Job>;
  /** @deprecated Use `solve`. This calls the legacy synchronous `/solve` endpoint. */
  solveDeprecated(params: SolveDeprecatedParams): Promise<SolveDeprecatedResult>;
  /** Posts to the synchronous `/solve` and resolves with the Kasada session directly. */
  kasadaLogin(params: KasadaLoginParams): Promise<KasadaResult>;
  /** @deprecated Use `kasadaLogin` — it now posts to the same synchronous `/solve`; this alias stays for back-compat. */
  kasadaLoginDeprecated(params: KasadaLoginParams): Promise<KasadaResult>;
  /** Posts to the synchronous `/solve` and resolves with the refreshed Kasada session directly. */
  kasadaReload(session: KasadaResult | KasadaReloadParams, opts?: { signal?: AbortSignal; idempotencyKey?: string }): Promise<KasadaResult>;
  /** @deprecated Use `kasadaReload` — it now posts to the same synchronous `/solve`; this alias stays for back-compat. */
  kasadaReloadDeprecated(session: KasadaResult | KasadaReloadParams): Promise<KasadaResult>;
  /** Submits to `/v2/solve` and polls for the evaluate decision. */
  evaluate(params: EvaluateParams): Promise<EvaluateResult>;
  /** @deprecated Use `evaluate`. This calls the legacy synchronous `/solve` endpoint. */
  evaluateDeprecated(params: EvaluateParams): Promise<EvaluateResult>;
  checkBalance(): Promise<Balance>;
}

export function deriveTask(enterprise: boolean, hasProxy: boolean, version?: 'v2' | 'v3'): Task;
export function toKasadaReloadParams(session: KasadaResult | KasadaReloadParams): KasadaReloadParams;
export const TASKS: Task[];
/**
 * UA sent on reCAPTCHA, tmpt, and evaluate calls that omit `userAgent` — the Chrome 151 Windows
 * desktop profile the solver fleet runs. Never sent on Kasada tasks.
 */
export const DEFAULT_USER_AGENT: string;
/** The retry policy in force when `ClientOptions.retry` is omitted. */
export const DEFAULT_RETRY: Readonly<Required<Omit<RetryOptions, 'enabled'>>>;
