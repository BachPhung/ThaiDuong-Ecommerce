// Run: node --test src/lib/loginRateLimit.test.mjs  (Node >= 22.18 strips TS types)
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  LOGIN_MAX_FAILURES,
  LOGIN_WINDOW_MS,
  MAX_TRACKED_CLIENTS,
  clearLoginFailures,
  clientKeyFromIp,
  loginRetryAfterMs,
  recordLoginFailure,
  retryAfterMs,
  withFailure,
  withoutClient,
} from "./loginRateLimit.ts";

const START = 1_000_000;
const CLIENT = "203.0.113.7";

function failTimes(log, clientKey, times, now) {
  return Array.from({ length: times }).reduce(
    (current) => withFailure(current, clientKey, now),
    log
  );
}

test("a client with no failures is allowed", () => {
  assert.equal(retryAfterMs(new Map(), CLIENT, START), 0);
});

test("a client stays allowed below the failure limit", () => {
  const log = failTimes(new Map(), CLIENT, LOGIN_MAX_FAILURES - 1, START);
  assert.equal(retryAfterMs(log, CLIENT, START), 0);
});

test("a client is locked for the rest of the window at the failure limit", () => {
  const log = failTimes(new Map(), CLIENT, LOGIN_MAX_FAILURES, START);
  assert.equal(retryAfterMs(log, CLIENT, START), LOGIN_WINDOW_MS);
  assert.equal(retryAfterMs(log, CLIENT, START + 60_000), LOGIN_WINDOW_MS - 60_000);
});

test("the lock lifts once the window has passed", () => {
  const log = failTimes(new Map(), CLIENT, LOGIN_MAX_FAILURES, START);
  assert.equal(retryAfterMs(log, CLIENT, START + LOGIN_WINDOW_MS), 0);
});

test("a failure after the window starts a fresh count", () => {
  const locked = failTimes(new Map(), CLIENT, LOGIN_MAX_FAILURES, START);
  const later = START + LOGIN_WINDOW_MS + 1;
  const log = withFailure(locked, CLIENT, later);
  assert.deepEqual(log.get(CLIENT), { count: 1, windowStartedAt: later });
  assert.equal(retryAfterMs(log, CLIENT, later), 0);
});

test("one client's failures do not lock another client", () => {
  const log = failTimes(new Map(), CLIENT, LOGIN_MAX_FAILURES, START);
  assert.equal(retryAfterMs(log, "198.51.100.9", START), 0);
});

test("clearing a client removes its failures", () => {
  const locked = failTimes(new Map(), CLIENT, LOGIN_MAX_FAILURES, START);
  assert.equal(retryAfterMs(withoutClient(locked, CLIENT), CLIENT, START), 0);
});

test("recording a failure does not change the previous log", () => {
  const before = new Map();
  const after = withFailure(before, CLIENT, START);
  assert.equal(before.size, 0);
  assert.equal(after.size, 1);
});

test("expired clients are dropped when a failure is recorded", () => {
  const old = withFailure(new Map(), "old-client", START);
  const log = withFailure(old, CLIENT, START + LOGIN_WINDOW_MS);
  assert.equal(log.has("old-client"), false);
  assert.equal(log.has(CLIENT), true);
});

test("the log never tracks more than the client cap", () => {
  const full = Array.from({ length: MAX_TRACKED_CLIENTS + 10 }).reduce(
    (log, _, index) => withFailure(log, `client-${index}`, START),
    new Map()
  );
  assert.equal(full.size, MAX_TRACKED_CLIENTS);
  assert.equal(full.has("client-0"), false);
  assert.equal(full.has(`client-${MAX_TRACKED_CLIENTS + 9}`), true);
});

test("the shared log locks a client after repeated failures and clears on success", () => {
  const client = "shared-log-client";
  Array.from({ length: LOGIN_MAX_FAILURES }).forEach(() =>
    recordLoginFailure(client, START)
  );
  assert.equal(loginRetryAfterMs(client, START), LOGIN_WINDOW_MS);

  clearLoginFailures(client);
  assert.equal(loginRetryAfterMs(client, START), 0);
});

test("an IPv4 address is its own client key", () => {
  assert.equal(clientKeyFromIp("203.0.113.7"), "203.0.113.7");
  assert.equal(clientKeyFromIp(" 203.0.113.7 "), "203.0.113.7");
});

test("IPv6 addresses in the same /64 share one client key", () => {
  const key = clientKeyFromIp("2001:db8:12:34::1");
  assert.equal(key, "2001:db8:12:34::/64");
  assert.equal(clientKeyFromIp("2001:db8:12:34:ffff:ffff:ffff:ffff"), key);
  assert.equal(clientKeyFromIp("2001:0DB8:0012:0034:0:0:0:2"), key);
});

test("compressed IPv6 forms expand before the /64 is taken", () => {
  assert.equal(clientKeyFromIp("2001:db8::1"), "2001:db8:0:0::/64");
  assert.equal(clientKeyFromIp("2001:db8:0:0:1::"), "2001:db8:0:0::/64");
  assert.equal(clientKeyFromIp("::1"), "0:0:0:0::/64");
});

test("IPv6 addresses in different /64s get different client keys", () => {
  assert.notEqual(
    clientKeyFromIp("2001:db8:12:34::1"),
    clientKeyFromIp("2001:db8:12:35::1")
  );
});

test("an IPv4-mapped IPv6 address is keyed by its IPv4 part", () => {
  assert.equal(clientKeyFromIp("::ffff:203.0.113.7"), "203.0.113.7");
  assert.equal(clientKeyFromIp("::FFFF:198.51.100.9"), "198.51.100.9");
  assert.notEqual(
    clientKeyFromIp("::ffff:cb00:7107"),
    clientKeyFromIp("::ffff:c633:6409")
  );
});

test("a value that is not a valid address is kept as an opaque key", () => {
  assert.equal(clientKeyFromIp("not:an:ip"), "not:an:ip");
  assert.equal(clientKeyFromIp("1:2:3:4:5:6:7:8:9"), "1:2:3:4:5:6:7:8:9");
  assert.equal(clientKeyFromIp("2001:db8::zzzz"), "2001:db8::zzzz");
  assert.equal(clientKeyFromIp("1::2::3"), "1::2::3");
});
