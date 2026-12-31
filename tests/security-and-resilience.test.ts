import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createAdminSessionPayload,
  signAdminSession,
  verifyAdminSession,
} from "../src/lib/admin/auth";
import { CircuitBreaker, CircuitOpenError } from "../src/lib/gn/resilience";
import { reportRuntimeError } from "../src/lib/observability/error-reporter";
import {
  countWords,
  validateEmail,
  validateMessage,
  validateName,
} from "../src/lib/contact/validation";

describe("Admin session signing & verification", () => {
  it("accepts a valid signed superadmin session", async () => {
    const payload = createAdminSessionPayload("gauravpatil5737@gmail.com", undefined, "Gaurav");
    const token = await signAdminSession(payload);
    const verified = await verifyAdminSession(token);
    assert.ok(verified);
    assert.equal(verified.email, "gauravpatil5737@gmail.com");
  });

  it("rejects tampered signatures and unsigned tokens", async () => {
    const payload = createAdminSessionPayload("gauravpatil5737@gmail.com");
    const token = await signAdminSession(payload);
    assert.equal(await verifyAdminSession(`${token}x`), null);
    assert.equal(await verifyAdminSession("unsigned-payload"), null);
    assert.equal(await verifyAdminSession(""), null);
  });

  it("rejects expired sessions", async () => {
    const expired = createAdminSessionPayload("gauravpatil5737@gmail.com", undefined, "Gaurav", -1000);
    const token = await signAdminSession(expired);
    assert.equal(await verifyAdminSession(token), null);
  });

  it("rejects unauthorized email identities even when properly signed", async () => {
    const payload = createAdminSessionPayload("attacker@example.com");
    const token = await signAdminSession(payload);
    assert.equal(await verifyAdminSession(token), null);
  });
});

describe("CircuitBreaker resilience", () => {
  it("opens after threshold failures and blocks calls until cooldown", async () => {
    const breaker = new CircuitBreaker(2, 50);

    await assert.rejects(() => breaker.run(async () => { throw new Error("boom-1"); }));
    assert.equal(breaker.snapshot().state, "closed");

    await assert.rejects(() => breaker.run(async () => { throw new Error("boom-2"); }));
    assert.equal(breaker.snapshot().state, "open");

    await assert.rejects(
      () => breaker.run(async () => "should-not-run"),
      CircuitOpenError
    );

    await new Promise((resolve) => setTimeout(resolve, 60));
    assert.equal(breaker.snapshot().state, "half-open");

    const recovered = await breaker.run(async () => "ok");
    assert.equal(recovered, "ok");
    assert.equal(breaker.snapshot().state, "closed");
  });
});

describe("Contact form validation", () => {
  it("counts words and accepts valid contact inputs", () => {
    assert.equal(countWords("  Hello   world  "), 2);
    assert.equal(validateName("Gaurav Patil").isValid, true);
    assert.equal(validateEmail("founder@acme.dev").isValid, true);
    assert.equal(validateMessage("Interested in discussing a Next.js architecture role.").isValid, true);
  });

  it("blocks script injection and spam patterns", () => {
    const result = validateMessage("<script>alert(1)</script>");
    assert.equal(result.isValid, false);
  });
});

describe("Runtime error reporter", () => {
  it("returns structured error payload including digest", () => {
    const original = console.error;
    console.error = () => {};
    try {
      const err = Object.assign(new Error("Test failure"), { digest: "abc123" });
      const report = reportRuntimeError("test:suite", err, { route: "/" });
      assert.equal(report.source, "test:suite");
      assert.equal(report.message, "Test failure");
      assert.equal(report.digest, "abc123");
      assert.ok(report.timestamp);
    } finally {
      console.error = original;
    }
  });
});
