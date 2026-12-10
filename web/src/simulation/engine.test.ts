import { describe, expect, it } from "vitest";
import { buildCustomTransferSteps, buildScenarioSteps } from "./engine";
import { NARRATION_CATALOG } from "./narrationCatalog";
import { SCENARIOS } from "./scenariosMeta";

describe("Fintech simulation engine invariants", () => {
  it("happy-path produces balanced double-entry ledger and healthy reconciliation", () => {
    const steps = buildScenarioSteps("happy-path");
    const last = steps[steps.length - 1];
    const alice = last.snapshot.accounts.find((a) => a.id === "acc-alice-inr")!;
    const bob = last.snapshot.accounts.find((a) => a.id === "acc-bob-inr")!;

    expect(alice.balance).toBe(8000);
    expect(bob.balance).toBe(7000);
    expect(last.snapshot.payments[0].status).toBe("COMPLETED");
    expect(last.snapshot.outboxEvents[0].published).toBe(true);
    expect(last.snapshot.ledgerEntries).toHaveLength(2);
    expect(
      last.snapshot.ledgerEntries
        .filter((e) => e.entryType === "DEBIT")
        .reduce((s, e) => s + e.amount, 0),
    ).toBe(
      last.snapshot.ledgerEntries
        .filter((e) => e.entryType === "CREDIT")
        .reduce((s, e) => s + e.amount, 0),
    );
    expect(
      last.snapshot.reconciliations.every((r) => r.status === "HEALTHY"),
    ).toBe(true);
    expect(last.snapshot.notifications[0].type).toBe("PAYMENT_COMPLETED");
  });

  it("insufficient-balance leaves balances untouched with 0 ledger entries", () => {
    const steps = buildScenarioSteps("insufficient-balance");
    const last = steps[steps.length - 1];
    const alice = last.snapshot.accounts.find((a) => a.id === "acc-alice-inr")!;

    expect(alice.balance).toBe(10000);
    expect(last.snapshot.payments[0].status).toBe("FAILED");
    expect(last.snapshot.payments[0].failureReason).toBe("INSUFFICIENT_BALANCE");
    expect(last.snapshot.ledgerEntries).toHaveLength(0);
    expect(last.snapshot.notifications[0].type).toBe("PAYMENT_FAILED");
  });

  it("concurrent-double-spend allows only one ₹800 transfer out of ₹1,000", () => {
    const steps = buildScenarioSteps("concurrent-double-spend");
    const last = steps[steps.length - 1];
    const alice = last.snapshot.accounts.find((a) => a.id === "acc-alice-inr")!;

    expect(alice.balance).toBe(200);
    expect(alice.balance).toBeGreaterThanOrEqual(0);
    expect(last.snapshot.payments.filter((p) => p.status === "COMPLETED")).toHaveLength(1);
    expect(last.snapshot.payments.filter((p) => p.status === "FAILED")).toHaveLength(1);
    expect(
      last.snapshot.reconciliations.every((r) => r.status === "HEALTHY"),
    ).toBe(true);
  });

  it("kafka-outage keeps outbox unpublished during outage and delivers on recovery", () => {
    const steps = buildScenarioSteps("kafka-outage");
    const outageStep = steps.find((s) => s.title.includes("Kafka Offline"))!;
    expect(outageStep.snapshot.outboxEvents[0].published).toBe(false);
    expect(outageStep.snapshot.outboxEvents[0].attemptCount).toBe(1);

    const last = steps[steps.length - 1];
    expect(last.snapshot.outboxEvents[0].published).toBe(true);
    expect(last.snapshot.outboxEvents[0].attemptCount).toBe(2);
    expect(last.snapshot.payments[0].status).toBe("COMPLETED");
  });

  it("redis-outage fails closed on gateway payment write", () => {
    const steps = buildScenarioSteps("redis-outage");
    const gatewayStep = steps.find((s) => s.httpOrTopicLabel?.includes("503"))!;
    expect(gatewayStep.outcome).toBe("error");
    expect(gatewayStep.snapshot.payments).toHaveLength(0);
  });

  it("stuck-recovery transitions PROCESSING to COMPLETED without duplicate ledger entries", () => {
    const steps = buildScenarioSteps("stuck-recovery");
    const last = steps[steps.length - 1];
    expect(last.snapshot.payments[0].status).toBe("COMPLETED");
    expect(last.snapshot.payments[0].recoveryAttemptCount).toBe(1);
    expect(last.snapshot.ledgerEntries).toHaveLength(2);
  });

  it("custom transfer validates inactive account and currency mismatch", () => {
    const inactiveSteps = buildCustomTransferSteps({
      senderKey: "alice",
      receiverKey: "inactive",
      amount: 500,
      currency: "INR",
      idempotencyKey: "k-inactive",
      redisOnline: true,
      kafkaOnline: true,
      spoofSenderHeader: false,
      duplicateRetry: false,
    });
    expect(inactiveSteps.at(-1)!.snapshot.payments[0].failureReason).toBe(
      "ACCOUNT_INACTIVE",
    );

    const usdSteps = buildCustomTransferSteps({
      senderKey: "alice",
      receiverKey: "usd",
      amount: 500,
      currency: "INR",
      idempotencyKey: "k-usd",
      redisOnline: true,
      kafkaOnline: true,
      spoofSenderHeader: false,
      duplicateRetry: false,
    });
    expect(usdSteps.at(-1)!.snapshot.payments[0].failureReason).toBe(
      "CURRENCY_MISMATCH",
    );
  });

  it("every registered scenario produces valid sequential steps", () => {
    for (const s of SCENARIOS) {
      const steps = buildScenarioSteps(s.id);
      expect(steps.length).toBeGreaterThanOrEqual(2);
      steps.forEach((step, idx) => {
        expect(step.stepNumber).toBe(idx + 1);
        expect(step.purpose.trim().length).toBeGreaterThan(10);
        expect(step.realWorldExample.trim().length).toBeGreaterThan(10);
        expect(step.happyExpectation.trim().length).toBeGreaterThan(10);
        expect(step.edgeCaseExpectation.trim().length).toBeGreaterThan(10);
        expect(NARRATION_CATALOG[step.narrationKey].en.length).toBeGreaterThan(10);
        expect(NARRATION_CATALOG[step.narrationKey].hi.length).toBeGreaterThan(10);
      });
    }
  });
});
