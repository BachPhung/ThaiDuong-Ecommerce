/**
 * Failed-login limiter for the admin area.
 *
 * A client is locked out once it reaches LOGIN_MAX_FAILURES wrong passwords
 * inside one LOGIN_WINDOW_MS window; the lock lifts when that window ends.
 *
 * The log lives in module memory, so on Cloudflare Pages it is per worker
 * isolate: it slows password guessing down but is not a hard guarantee.
 * A strong ADMIN_PASSWORD remains the real protection. A Cloudflare
 * rate-limiting rule helps too, but it must cover POST requests site-wide:
 * a Server Action can be posted to any page, not only /admin/login.
 */

export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
/** Upper bound on tracked clients so the log cannot grow without limit. */
export const MAX_TRACKED_CLIENTS = 5000;

export type FailureRecord = {
  readonly count: number;
  readonly windowStartedAt: number;
};
export type FailureLog = ReadonlyMap<string, FailureRecord>;

const IPV6_GROUP_COUNT = 8;
/** An IPv6 customer usually owns a whole /64, so that is one client. */
const IPV6_CLIENT_PREFIX_GROUPS = 4;
const IPV4_MAPPED_PREFIX_GROUPS = 5;
const IPV4_MAPPED_MARKER = "ffff";
const HEXTET = /^[0-9a-f]{1,4}$/;
const IPV4_MAPPED_DOTTED = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/;

/** The 8 groups of an IPv6 address without leading zeros, or null if malformed. */
function expandIpv6(address: string): readonly string[] | null {
  const halves = address.split("::");
  if (halves.length > 2) return null;

  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves[1] ? halves[1].split(":") : [];
  const missing = IPV6_GROUP_COUNT - head.length - tail.length;
  const isCompressed = halves.length === 2;
  if (isCompressed ? missing < 1 : missing !== 0) return null;

  const zeros = Array.from({ length: missing }, () => "0");
  const groups = [...head, ...zeros, ...tail];
  if (!groups.every((group) => HEXTET.test(group))) return null;
  return groups.map((group) => parseInt(group, 16).toString(16));
}

function isIpv4Mapped(groups: readonly string[]): boolean {
  return (
    groups.slice(0, IPV4_MAPPED_PREFIX_GROUPS).every((group) => group === "0") &&
    groups[IPV4_MAPPED_PREFIX_GROUPS] === IPV4_MAPPED_MARKER
  );
}

/**
 * Limiter key for a client IP: IPv4 as is, IPv6 by its /64 so a client cannot
 * dodge the lock by hopping between addresses of its own prefix.
 */
export function clientKeyFromIp(ip: string): string {
  const address = ip.trim().toLowerCase();
  if (!address.includes(":")) return address;

  const mappedIpv4 = IPV4_MAPPED_DOTTED.exec(address);
  if (mappedIpv4) return mappedIpv4[1];

  const groups = expandIpv6(address);
  if (!groups || isIpv4Mapped(groups)) return address;
  return `${groups.slice(0, IPV6_CLIENT_PREFIX_GROUPS).join(":")}::/64`;
}

function isWindowOpen(record: FailureRecord, now: number): boolean {
  return now - record.windowStartedAt < LOGIN_WINDOW_MS;
}

/** Milliseconds the client must still wait; 0 means it may try now. */
export function retryAfterMs(
  log: FailureLog,
  clientKey: string,
  now: number
): number {
  const record = log.get(clientKey);
  if (!record || !isWindowOpen(record, now)) return 0;
  if (record.count < LOGIN_MAX_FAILURES) return 0;
  return record.windowStartedAt + LOGIN_WINDOW_MS - now;
}

/** New log with one more failure for the client; expired clients are dropped. */
export function withFailure(
  log: FailureLog,
  clientKey: string,
  now: number
): FailureLog {
  const previous = log.get(clientKey);
  const record: FailureRecord =
    previous && isWindowOpen(previous, now)
      ? { count: previous.count + 1, windowStartedAt: previous.windowStartedAt }
      : { count: 1, windowStartedAt: now };

  const otherOpenClients = Array.from(log).filter(
    ([key, other]) => key !== clientKey && isWindowOpen(other, now)
  );
  const mostRecentOthers = otherOpenClients.slice(-(MAX_TRACKED_CLIENTS - 1));

  return new Map<string, FailureRecord>([
    ...mostRecentOthers,
    [clientKey, record],
  ]);
}

/** New log without the client (used after a successful login). */
export function withoutClient(log: FailureLog, clientKey: string): FailureLog {
  return new Map(Array.from(log).filter(([key]) => key !== clientKey));
}

let failureLog: FailureLog = new Map();

export function loginRetryAfterMs(
  clientKey: string,
  now: number = Date.now()
): number {
  return retryAfterMs(failureLog, clientKey, now);
}

export function recordLoginFailure(
  clientKey: string,
  now: number = Date.now()
): void {
  failureLog = withFailure(failureLog, clientKey, now);
}

export function clearLoginFailures(clientKey: string): void {
  failureLog = withoutClient(failureLog, clientKey);
}
