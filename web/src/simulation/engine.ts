import {
  AccountRecord,
  CustomSimulationConfig,
  InfraState,
  LedgerEntryRecord,
  LedgerProcessingResultRecord,
  NotificationRecord,
  OutboxRecord,
  PaymentRecord,
  ReconciliationSummary,
  ScenarioDefinition,
  ScenarioId,
  SystemSnapshot,
  WorkflowStep,
} from "./types";

export const ALICE_OWNER_ID = "11111111-1111-1111-1111-111111111111";
export const BOB_OWNER_ID = "22222222-2222-2222-2222-222222222222";
export const CHARLIE_OWNER_ID = "33333333-3333-3333-3333-333333333333";
export const INACTIVE_OWNER_ID = "44444444-4444-4444-4444-444444444444";
export const USD_OWNER_ID = "55555555-5555-5555-5555-555555555555";

export const SCENARIOS: ScenarioDefinition[] = [
  {
    id: "happy-path",
    label: "Happy Path (End-to-End Saga)",
    shortLabel: "Happy Path",
    badge: "COMPLETED",
    description:
      "Walks a ₹2,000 payment from Alice to Bob through JWT auth, Redis rate limiting, atomic Payment + Outbox commit, Kafka delivery, deterministic double-entry ledgering, and notification persistence.",
    keyGuarantee: "Double-entry DEBIT == CREDIT with zero distributed 2PC transactions.",
  },
  {
    id: "insufficient-balance",
    label: "Insufficient Balance (Zero Mutation)",
    shortLabel: "Low Balance",
    badge: "FAILED",
    description:
      "Alice tries to send ₹15,000 with only ₹10,000 available. LedgerService rejects the transfer inside the locked DB transaction with zero balance mutation and zero ledger entries.",
    keyGuarantee: "0 balance mutation, 0 DEBIT, 0 CREDIT on business rejection.",
  },
  {
    id: "idempotency",
    label: "Idempotency Replay vs 409 Conflict",
    shortLabel: "Idempotency",
    badge: "200 / 409",
    description:
      "First request succeeds. Retrying with the same idempotencyKey and identical payload safely returns the existing payment; reusing the key with a modified amount returns 409 Conflict.",
    keyGuarantee: "Client-owned idempotencyKey prevents duplicate charges and payload tampering.",
  },
  {
    id: "concurrent-double-spend",
    label: "Concurrent Double-Spend + Deadlock Safety",
    shortLabel: "Double-Spend",
    badge: "LOCKED",
    description:
      "Alice starts with ₹1,000 and two ₹800 payments arrive simultaneously. Deterministic UUID lock ordering prevents deadlocks and PostgreSQL FOR UPDATE blocks the second spend.",
    keyGuarantee: "Balance never becomes negative; concurrent spend of 2×800 from 1000 is impossible.",
  },
  {
    id: "kafka-outage",
    label: "Kafka Outage & Outbox Retry",
    shortLabel: "Kafka Outage",
    badge: "OUTBOX",
    description:
      "Kafka goes down before payment creation. Payment and Outbox rows still commit atomically; OutboxPublisher retries until Kafka recovers and completes the Saga without losing the payment.",
    keyGuarantee: "Transactional Outbox decouples HTTP acceptance from broker availability.",
  },
  {
    id: "redis-outage",
    label: "Redis Outage (Fail-Closed vs Fallback)",
    shortLabel: "Redis Outage",
    badge: "503 / DB",
    description:
      "Demonstrates asymmetric Redis failure policy: API Gateway fails closed (503) on protected payment writes when Redis is down, while Ledger read queries gracefully fall back to PostgreSQL.",
    keyGuarantee: "Never bypass rate limits on outages; never block ledger reads on cache outages.",
  },
  {
    id: "stuck-recovery",
    label: "Stuck Payment Recovery Job",
    shortLabel: "Recovery",
    badge: "RECOVERY",
    description:
      "Simulates a lost ledger.completed event leaving a payment in PROCESSING past timeout. StuckPaymentRecoveryService queries Ledger internal recovery state and resolves it safely.",
    keyGuarantee: "Never blindly marks unknown financial outcomes FAILED; recovers idempotently.",
  },
  {
    id: "spoofed-header",
    label: "Spoofed Header Security Defense",
    shortLabel: "Security",
    badge: "403 BLOCKED",
    description:
      "Attacker injects forged X-USER-ID and X-USER-ROLES=ADMIN headers. Gateway strips untrusted headers, extracts identity solely from JWT, and PaymentController blocks sender impersonation.",
    keyGuarantee: "Client-supplied identity headers are stripped before routing.",
  },
];

function createBaseAccounts(aliceBalance = 10000): AccountRecord[] {
  return [
    {
      id: "acc-alice-inr",
      ownerId: ALICE_OWNER_ID,
      ownerName: "Alice (Sender)",
      currency: "INR",
      balance: aliceBalance,
      openingBalance: aliceBalance,
      status: "ACTIVE",
    },
    {
      id: "acc-bob-inr",
      ownerId: BOB_OWNER_ID,
      ownerName: "Bob (Receiver)",
      currency: "INR",
      balance: 5000,
      openingBalance: 5000,
      status: "ACTIVE",
    },
    {
      id: "acc-charlie-inr",
      ownerId: CHARLIE_OWNER_ID,
      ownerName: "Charlie",
      currency: "INR",
      balance: 1000,
      openingBalance: 1000,
      status: "ACTIVE",
    },
    {
      id: "acc-frozen-inr",
      ownerId: INACTIVE_OWNER_ID,
      ownerName: "Frozen Merchant",
      currency: "INR",
      balance: 2500,
      openingBalance: 2500,
      status: "INACTIVE",
    },
    {
      id: "acc-us-usd",
      ownerId: USD_OWNER_ID,
      ownerName: "US Vendor",
      currency: "USD",
      balance: 3000,
      openingBalance: 3000,
      status: "ACTIVE",
    },
  ];
}

function computeReconciliations(
  accounts: AccountRecord[],
  ledgerEntries: LedgerEntryRecord[],
): ReconciliationSummary[] {
  return accounts.map((acc) => {
    const credits = ledgerEntries
      .filter((e) => e.accountId === acc.id && e.entryType === "CREDIT")
      .reduce((sum, e) => sum + e.amount, 0);
    const debits = ledgerEntries
      .filter((e) => e.accountId === acc.id && e.entryType === "DEBIT")
      .reduce((sum, e) => sum + e.amount, 0);
    const expectedBalance = acc.openingBalance + credits - debits;
    return {
      accountId: acc.id,
      ownerName: acc.ownerName,
      openingBalance: acc.openingBalance,
      credits,
      debits,
      expectedBalance,
      actualBalance: acc.balance,
      status:
        expectedBalance === acc.balance
          ? "HEALTHY"
          : "RECONCILIATION_MISMATCH",
    };
  });
}

interface MutableState {
  accounts: AccountRecord[];
  payments: PaymentRecord[];
  outboxEvents: OutboxRecord[];
  ledgerEntries: LedgerEntryRecord[];
  processingResults: LedgerProcessingResultRecord[];
  notifications: NotificationRecord[];
  infra: InfraState;
}

function cloneSnapshot(
  state: MutableState,
  changedTables: SystemSnapshot["changedTables"] = [],
): SystemSnapshot {
  const accounts = state.accounts.map((a) => ({ ...a }));
  const ledgerEntries = state.ledgerEntries.map((e) => ({ ...e }));
  return {
    accounts,
    payments: state.payments.map((p) => ({ ...p })),
    outboxEvents: state.outboxEvents.map((o) => ({ ...o })),
    ledgerEntries,
    processingResults: state.processingResults.map((r) => ({ ...r })),
    notifications: state.notifications.map((n) => ({ ...n })),
    reconciliations: computeReconciliations(accounts, ledgerEntries),
    infra: { ...state.infra },
    changedTables,
  };
}

function createInitialState(aliceBalance = 10000): MutableState {
  return {
    accounts: createBaseAccounts(aliceBalance),
    payments: [],
    outboxEvents: [],
    ledgerEntries: [],
    processingResults: [],
    notifications: [],
    infra: {
      redisOnline: true,
      kafkaOnline: true,
      rateLimitTokens: 5,
      rateLimitCapacity: 5,
      cachePrimed: true,
      activeTopic: null,
    },
  };
}

export function buildCustomTransferSteps(
  config: CustomSimulationConfig,
): WorkflowStep[] {
  const steps: WorkflowStep[] = [];
  const state = createInitialState(config.senderKey === "alice" ? 10000 : 1000);
  state.infra.redisOnline = config.redisOnline;
  state.infra.kafkaOnline = config.kafkaOnline;

  const sender =
    config.senderKey === "alice"
      ? state.accounts[0]
      : state.accounts[2];
  const receiver =
    config.receiverKey === "bob"
      ? state.accounts[1]
      : config.receiverKey === "inactive"
        ? state.accounts[3]
        : state.accounts[4];

  const paymentId = "pay-9a4c-0001";
  const outboxId = "outbox-7f21-0001";
  const txId = "ltx-4b88-0001";
  const amount = Math.max(1, Math.round(config.amount));
  const idempotencyKey = config.idempotencyKey.trim() || "demo-payment-001";

  const pushStep = (
    step: Omit<WorkflowStep, "stepNumber" | "id" | "snapshot">,
    changed: SystemSnapshot["changedTables"] = [],
  ) => {
    const stepNumber = steps.length + 1;
    steps.push({
      ...step,
      id: `step-${stepNumber}`,
      stepNumber,
      snapshot: cloneSnapshot(state, changed),
    });
  };

  // Step 1: Client sends HTTP request to API Gateway
  pushStep({
    title: "Client Submits Payment Request",
    activeNode: "client",
    fromNode: "client",
    toNode: "api-gateway",
    httpOrTopicLabel: "POST /api/payments/pay",
    outcome: "info",
    summary: `${sender.ownerName.split(" ")[0]} sends POST /api/payments/pay for ${amount} ${config.currency} to ${receiver.ownerName} with client-generated idempotencyKey="${idempotencyKey}".`,
    whyItMatters:
      "The client owns idempotencyKey generation: new payments get a fresh key, while network retries reuse the exact same key so PaymentService never double-charges.",
    purpose:
      "Start the payment safely by attaching both your login token (JWT) and a unique client-generated receipt number (idempotencyKey).",
    realWorldExample:
      "Ordering coffee on an app in a weak-signal elevator: your phone attaches an order ID so if you tap 'Pay' twice, the café only charges you once.",
    narrationKey: "client-submit",
    happyExpectation: "Valid JWT + fresh idempotencyKey passes gateway and enters PaymentService.",
    edgeCaseExpectation: "Missing/expired JWT returns 401; duplicate key replays or conflicts (409).",
    codeRef: {
      file: "payment-service/.../PaymentController.java",
      method: "createPayment(@RequestHeader(\"X-USER-ID\") String authenticatedUserId, @RequestBody CreatePaymentRequest request)",
      snippet: `if (!userId.equals(request.getSenderId())) {\n    throw new SenderIdentityMismatchException();\n}\nreturn paymentService.createPayment(request);`,
    },
    payload: {
      headers: {
        Authorization: "Bearer eyJhbGciOiJIUzI1NiJ9...",
        ...(config.spoofSenderHeader
          ? { "X-USER-ID": receiver.ownerId, "X-USER-ROLES": "ADMIN" }
          : {}),
      },
      body: {
        senderId: sender.ownerId,
        receiverId: receiver.ownerId,
        amount,
        currency: config.currency,
        idempotencyKey,
      },
    },
  });

  // Step 2: Gateway JWT Filter + Header Sanitization
  pushStep({
    title: "API Gateway Sanitizes Headers & Validates JWT",
    activeNode: "api-gateway",
    fromNode: "api-gateway",
    toNode: "api-gateway",
    httpOrTopicLabel: "JwtAuthenticationFilter",
    outcome: config.spoofSenderHeader ? "warning" : "success",
    summary: config.spoofSenderHeader
      ? `Spoofed X-USER-ID and X-USER-ROLES=ADMIN headers were stripped! Gateway validated the Bearer JWT and re-injected trusted X-USER-ID=${sender.ownerId.slice(0, 8)}... with role USER.`
      : `JwtAuthenticationFilter stripped any untrusted identity headers, verified the JWT signature, and injected trusted X-USER-ID=${sender.ownerId.slice(0, 8)}... and X-USER-ROLES=USER.`,
    whyItMatters:
      "Downstream microservices trust X-USER-ID only because the gateway unconditionally strips client-supplied identity headers before re-attaching claims from the signed JWT.",
    purpose:
      "Authenticate the caller at the front door and strip any fake identity headers before any microservice sees the request.",
    realWorldExample:
      "A bank security guard rips off any handwritten 'I am Alice / Admin' sticker you taped to your jacket and checks your official passport (JWT) instead.",
    narrationKey: "gateway-jwt",
    happyExpectation: "Strips client X-USER-* headers, verifies JWT, injects trusted X-USER-ID.",
    edgeCaseExpectation: "Spoofed X-USER-ID/ADMIN headers are wiped; sender mismatch is blocked (403).",
    codeRef: {
      file: "api-gateway/.../JwtAuthenticationFilter.java",
      method: "stripClientIdentityHeaders(ServerWebExchange exchange)",
      snippet: `ServerHttpRequest sanitized = exchange.getRequest().mutate()\n    .headers(h -> { h.remove("X-USER-ID"); h.remove("X-USER-ROLES"); })\n    .build();\n// Re-attach verified userId + roles from JWT claims`,
    },
    payload: {
      strippedHeaders: ["X-USER-ID", "X-USER-ROLES"],
      trustedInjectedHeaders: {
        "X-USER-ID": sender.ownerId,
        "X-USER-ROLES": "USER",
      },
    },
  });

  if (config.spoofSenderHeader) {
    pushStep({
      title: "Sender Impersonation Blocked (403 Forbidden)",
      activeNode: "payment-service",
      fromNode: "api-gateway",
      toNode: "payment-service",
      httpOrTopicLabel: "403 SENDER_IDENTITY_MISMATCH",
      outcome: "error",
      summary:
        "Scenario demonstrates defense: if a caller sends someone else's senderId in the body while authenticated as another user, PaymentController rejects the mismatch before touching the DB.",
      whyItMatters:
        "Prevents IDOR / horizontal privilege escalation where user B initiates transfers out of user A's wallet.",
      purpose:
        "Verify that the authenticated JWT user actually owns the sender account requested in the JSON body.",
      realWorldExample:
        "Even after passing the front door with your own ID, the teller rejects you if the withdrawal slip has someone else's account name written on it.",
      narrationKey: "security-blocked",
      happyExpectation: "When authenticatedUserId == senderId, request proceeds to Redis rate limiter.",
      edgeCaseExpectation: "Mismatch throws SenderIdentityMismatchException (403) before any DB write.",
      codeRef: {
        file: "payment-service/.../PaymentController.java",
        method: "createPayment",
        snippet: `if (!userId.equals(request.getSenderId())) {\n    throw new SenderIdentityMismatchException();\n}`,
      },
      payload: {
        status: 403,
        error: "SENDER_IDENTITY_MISMATCH",
        message: "Authenticated user does not match senderId",
      },
    });
    return steps;
  }

  // Step 3: Redis Rate Limiting Check
  if (!state.infra.redisOnline) {
    pushStep(
      {
        title: "Gateway Fails Closed on Redis Outage (503)",
        activeNode: "redis",
        fromNode: "api-gateway",
        toNode: "redis",
        httpOrTopicLabel: "503 SERVICE_UNAVAILABLE",
        outcome: "error",
        summary:
          "RedisRateLimitAvailabilityFilter pinged Redis with a 2s timeout and failed. Protected /api/payments/** traffic fails closed with HTTP 503 instead of bypassing rate limiting.",
        whyItMatters:
          "Payment creation endpoints must never run unprotected when Redis rate limiting is unavailable. Auth & Ledger reads degrade differently.",
        purpose:
          "Protect payment write APIs from floods by failing closed (503) whenever the Redis rate-limiter cannot be reached.",
        realWorldExample:
          "If the bank's crowd-control turnstile loses power, we close the transfer counter temporarily rather than letting unlimited unmonitored traffic rush the vault.",
        narrationKey: "redis-outage-503",
        happyExpectation: "When Redis responds PONG, token bucket checks allow up to 5 req/s burst.",
        edgeCaseExpectation: "Redis outage fails closed with 503 on /api/payments/**; auth/reads stay up.",
        codeRef: {
          file: "api-gateway/.../RedisRateLimitAvailabilityFilter.java",
          method: "filter(ServerWebExchange exchange, GatewayFilterChain chain)",
          snippet: `return redisConnectionFactory.getReactiveConnection().ping()\n    .timeout(Duration.ofSeconds(2))\n    .onErrorResume(ex -> {\n        metrics.recordRedisFailure();\n        exchange.getResponse().setStatusCode(HttpStatus.SERVICE_UNAVAILABLE);\n        return exchange.getResponse().setComplete();\n    });`,
        },
        payload: {
          httpStatus: 503,
          policy: "FAIL_CLOSED",
          path: "/api/payments/pay",
        },
      },
      ["infra"],
    );
    return steps;
  }

  state.infra.rateLimitTokens = Math.max(0, state.infra.rateLimitTokens - 1);
  pushStep(
    {
      title: "Redis Rate Limiter Permits Request",
      activeNode: "redis",
      fromNode: "api-gateway",
      toNode: "redis",
      httpOrTopicLabel: "PING PONG · 1 token consumed",
      outcome: "success",
      summary: `Redis responded to PING and the token-bucket limiter allowed the request (${state.infra.rateLimitTokens}/${state.infra.rateLimitCapacity} tokens remaining for ${sender.ownerName.split(" ")[0]}).`,
      whyItMatters:
        "Protects downstream payment & ledger databases from burst abuse per authenticated userId.",
      purpose:
        "Check that Redis is alive and deduct 1 token from the caller's per-user token bucket (5 requests/sec burst).",
      realWorldExample:
        "Like punching one slot on a 5-punch fast-pass card before entering the express lane—if you spam 20 requests at once, extras wait or get throttled.",
      narrationKey: "redis-permit",
      happyExpectation: "Consumes 1 token from per-user bucket and forwards to PaymentService.",
      edgeCaseExpectation: "Burst > 5 returns 429 Too Many Requests; Redis down triggers 503 fail-closed.",
      codeRef: {
        file: "api-gateway/.../application.yaml",
        method: "RequestRateLimiter",
        snippet: `redis-rate-limiter.replenishRate: 5\nredis-rate-limiter.burstCapacity: 5\nredis-rate-limiter.requestedTokens: 1`,
      },
      payload: {
        userKey: sender.ownerId,
        tokensRemaining: state.infra.rateLimitTokens,
        burstCapacity: state.infra.rateLimitCapacity,
      },
    },
    ["infra"],
  );

  // Step 4: Payment + Outbox Atomic Transaction
  state.payments.push({
    id: paymentId,
    senderId: sender.ownerId,
    receiverId: receiver.ownerId,
    amount,
    currency: config.currency,
    status: "PROCESSING",
    idempotencyKey,
    failureReason: null,
    recoveryAttemptCount: 0,
  });

  state.outboxEvents.push({
    id: outboxId,
    aggregateId: paymentId,
    eventType: "PAYMENT_CREATED",
    published: false,
    attemptCount: 0,
    lastError: null,
  });

  pushStep(
    {
      title: "Payment + Outbox Saved in Same DB Transaction",
      activeNode: "payment-service",
      fromNode: "api-gateway",
      toNode: "payment-service",
      httpOrTopicLabel: "@Transactional (payment_db)",
      outcome: "success",
      summary: `PaymentCreationService saved Payment (${paymentId}, CREATED → PROCESSING) and OutboxEvent (${outboxId}, published=false) inside one PostgreSQL transaction. Client receives 200 PROCESSING immediately.`,
      whyItMatters:
        "Avoids the dual-write problem: if DB commits, the outbox event is guaranteed to exist even if Kafka is unreachable or the JVM crashes immediately after.",
      purpose:
        "Record the payment and its outgoing Kafka event atomically in one database transaction so neither can succeed without the other.",
      realWorldExample:
        "Writing a check and dropping the delivery slip into a locked outbox on the same desk—even if the courier van breaks down, the slip is already recorded.",
      narrationKey: "payment-outbox-tx",
      happyExpectation: "Payment (PROCESSING) + OutboxEvent (published=false) commit together in payment_db.",
      edgeCaseExpectation: "If DB fails, both roll back cleanly; if Kafka is down, outbox waits safely.",
      codeRef: {
        file: "payment-service/.../PaymentCreationService.java",
        method: "createNewPayment(CreatePaymentRequest request)",
        snippet: `paymentRepository.saveAndFlush(payment); // CREATED\npaymentStateMachine.transition(payment, PaymentStatus.PROCESSING);\npaymentRepository.save(payment);\noutboxRepository.save(outboxEvent); // published = false`,
      },
      payload: {
        paymentId,
        status: "PROCESSING",
        outboxEventId: outboxId,
        published: false,
      },
    },
    ["payments", "outbox"],
  );

  // Step 5: Outbox Publisher -> Kafka
  if (!state.infra.kafkaOnline) {
    state.outboxEvents[0].attemptCount = 1;
    state.outboxEvents[0].lastError = "TimeoutException: Kafka broker unreachable";
    pushStep(
      {
        title: "Kafka Offline — Outbox Holds Event Safely",
        activeNode: "kafka",
        fromNode: "payment-service",
        toNode: "kafka",
        httpOrTopicLabel: "OutboxPublisher retry queued",
        outcome: "warning",
        summary:
          "OutboxPublisher polled outbox_events and failed to reach Kafka. It incremented attemptCount=1, recorded lastError, and left published=false so the payment is never lost.",
        whyItMatters:
          "Kafka outages do not lose committed payments or fail in-flight HTTP requests; the outbox row waits safely in payment_db.",
        purpose:
          "Keep unpublishable events safely parked in PostgreSQL with attempt counters until the Kafka broker comes back.",
        realWorldExample:
          "The courier truck is out of service, so the clerk leaves the delivery slip in the outbox tray and notes 'Attempt #1 failed' instead of throwing away your order.",
        narrationKey: "kafka-offline-outbox",
        happyExpectation: "Normally OutboxPublisher sends payments.created immediately on next 2s poll.",
        edgeCaseExpectation: "Kafka down increments attemptCount, logs lastError, and keeps published=false.",
        codeRef: {
          file: "payment-service/.../OutboxPublisher.java",
          method: "publishEvent(OutboxEvent event)",
          snippet: `// Mark published ONLY after Kafka ACK\nkafkaTemplate.send(topic, aggregateId.toString(), event).get(timeoutMs, MILLISECONDS);\nevent.setPublished(true);`,
        },
        payload: {
          outboxId,
          published: false,
          attemptCount: 1,
          lastError: "TimeoutException: Kafka broker unreachable",
        },
      },
      ["outbox"],
    );

    // Recover Kafka and retry
    state.infra.kafkaOnline = true;
    state.infra.activeTopic = "payments.created";
    state.outboxEvents[0].attemptCount = 2;
    state.outboxEvents[0].published = true;
    state.outboxEvents[0].lastError = null;
    pushStep(
      {
        title: "Kafka Recovers — Outbox Publishes payments.created",
        activeNode: "kafka",
        fromNode: "payment-service",
        toNode: "kafka",
        httpOrTopicLabel: "Topic: payments.created",
        outcome: "success",
        summary:
          "Kafka came back online. On the next 2s poll, OutboxPublisher published payments.created, waited for the broker ACK, and set published=true (attemptCount=2).",
        whyItMatters:
          "At-least-once delivery is guaranteed after recovery; downstream LedgerService handles duplicate deliveries idempotently.",
        purpose:
          "Flush pending outbox rows to Kafka once the broker recovers and mark them published only after broker ACK.",
        realWorldExample:
          "When the courier truck restarts, the clerk hands over the waiting slip, waits for a signed pickup receipt (ACK), and stamps it 'Sent'.",
        narrationKey: "kafka-recover-publish",
        happyExpectation: "Broker ACKs payments.created and OutboxPublisher marks published=true.",
        edgeCaseExpectation: "If ACK or DB update fails, row stays unpublished and Ledger deduplicates retries.",
        codeRef: {
          file: "payment-service/.../OutboxPublisher.java",
          method: "publishEvents()",
          snippet: `List<OutboxEvent> events = outboxRepository.findPendingForUpdate(batchSize);\nfor (OutboxEvent event : events) {\n    publishEvent(event);\n}`,
        },
        payload: {
          topic: "payments.created",
          paymentId,
          attemptCount: 2,
          published: true,
        },
      },
      ["outbox", "infra"],
    );
  } else {
    state.infra.activeTopic = "payments.created";
    state.outboxEvents[0].attemptCount = 1;
    state.outboxEvents[0].published = true;
    pushStep(
      {
        title: "OutboxPublisher Sends payments.created to Kafka",
        activeNode: "kafka",
        fromNode: "payment-service",
        toNode: "kafka",
        httpOrTopicLabel: "Topic: payments.created",
        outcome: "success",
        summary:
          "OutboxPublisher picked up the unpublished row via FOR UPDATE SKIP LOCKED, sent payments.created keyed by paymentId, and marked published=true after Kafka ACK.",
        whyItMatters:
          "Keying by paymentId preserves per-payment ordering, and marking published=true post-ACK prevents silent message drops.",
        purpose:
          "Decouple synchronous HTTP payment acceptance from asynchronous money movement by streaming payments.created through Kafka.",
        realWorldExample:
          "Handing your signed transfer slip to the bank's internal courier belt so you get an instant 'Processing' receipt instead of waiting at the counter.",
        narrationKey: "outbox-publish",
        happyExpectation: "Publishes payments.created keyed by paymentId and sets published=true post-ACK.",
        edgeCaseExpectation: "Broker timeout leaves published=false for automatic retry without data loss.",
        codeRef: {
          file: "payment-service/.../OutboxPublisher.java",
          method: "publishEvent(OutboxEvent event)",
          snippet: `kafkaTemplate.send(properties.getTopic(), event.getAggregateId().toString(), paymentEvent)\n    .get(properties.getSendTimeoutMs(), TimeUnit.MILLISECONDS);\nevent.setPublished(true);`,
        },
        payload: {
          topic: "payments.created",
          key: paymentId,
          senderId: sender.ownerId,
          receiverId: receiver.ownerId,
          amount,
          currency: config.currency,
        },
      },
      ["outbox", "infra"],
    );
  }

  // Step 6: LedgerService acquires deterministic locks
  const lockFirst =
    sender.ownerId.localeCompare(receiver.ownerId) < 0 ? sender : receiver;
  const lockSecond = lockFirst === sender ? receiver : sender;
  sender.locked = true;
  receiver.locked = true;

  pushStep(
    {
      title: "Ledger Locks Accounts in Deterministic UUID Order",
      activeNode: "ledger-service",
      fromNode: "kafka",
      toNode: "ledger-service",
      httpOrTopicLabel: "SELECT ... FOR UPDATE",
      outcome: "info",
      summary: `LedgerService checked ledger_processing_results (not yet processed) and acquired PostgreSQL pessimistic row locks in UUID order: first ${lockFirst.ownerName.split(" ")[0]}, then ${lockSecond.ownerName.split(" ")[0]}.`,
      whyItMatters:
        "If Alice→Bob and Bob→Alice run concurrently, locking lower UUID first prevents circular lock wait (deadlocks) while serializing balance updates.",
      purpose:
        "Prevent concurrent transfers from corrupting balances or deadlocking by locking both accounts in a consistent UUID order.",
      realWorldExample:
        "Two tellers handling Alice→Bob and Bob→Alice agree on a strict rule: always lock the smaller vault number first—so neither teller blocks the other forever.",
      narrationKey: "ledger-lock",
      happyExpectation: "Locks sender & receiver rows in ascending UUID order via FOR UPDATE.",
      edgeCaseExpectation: "Concurrent A→B and B→A transfers never deadlock; second waiter sees committed balance.",
      codeRef: {
        file: "ledger-service/.../LedgerService.java",
        method: "executeTransfer(PaymentCreatedEvent event)",
        snippet: `if (senderOwnerId.compareTo(receiverOwnerId) < 0) {\n    sender = findAndLockAccount(senderOwnerId);\n    receiver = findAndLockAccount(receiverOwnerId);\n} else {\n    receiver = findAndLockAccount(receiverOwnerId);\n    sender = findAndLockAccount(senderOwnerId);\n}`,
      },
      payload: {
        lockOrder: [lockFirst.ownerId, lockSecond.ownerId],
        idempotencyCheck: "ledger_processing_results -> NOT_FOUND",
      },
    },
    ["accounts"],
  );

  // Step 7: Ledger validation & transfer execution
  let failureReason: string | null = null;
  if (sender.status !== "ACTIVE" || receiver.status !== "ACTIVE") {
    failureReason = "ACCOUNT_INACTIVE";
  } else if (
    sender.currency !== config.currency ||
    receiver.currency !== config.currency
  ) {
    failureReason = "CURRENCY_MISMATCH";
  } else if (sender.balance < amount) {
    failureReason = "INSUFFICIENT_BALANCE";
  }

  sender.locked = false;
  receiver.locked = false;

  if (failureReason) {
    state.processingResults.push({
      paymentId,
      resultType: "FAILED",
      ledgerTransactionId: null,
      failureReason,
    });
    state.infra.activeTopic = "ledger.failed";

    pushStep(
      {
        title: `Ledger Rejects Transfer: ${failureReason}`,
        activeNode: "ledger-service",
        fromNode: "ledger-service",
        toNode: "kafka",
        httpOrTopicLabel: "Topic: ledger.failed",
        outcome: "error",
        summary: `Validation failed (${failureReason}). LedgerService rolled back any balance mutation, recorded FAILED in ledger_processing_results, created 0 DEBIT/CREDIT rows, and emitted ledger.failed.`,
        whyItMatters:
          "Failed business validations must leave balances untouched and produce zero ledger entries, while persisting the failure reason so duplicate Kafka deliveries return the same failure.",
        purpose:
          "Reject invalid transfers (low balance, frozen account, or currency mismatch) cleanly with zero accounting side effects.",
        realWorldExample:
          "Like an ATM checking your balance before dispensing cash: if you're short, it prints 'Insufficient funds' and leaves your ledger completely clean.",
        narrationKey: "ledger-reject",
        happyExpectation: "Valid accounts & sufficient balance proceed to atomic debit/credit.",
        edgeCaseExpectation: "Low balance, inactive account, or currency mismatch emits ledger.failed with 0 DB mutations.",
        codeRef: {
          file: "ledger-service/.../LedgerService.java",
          method: "processTransfer(PaymentCreatedEvent event)",
          snippet: `} catch (TransferFailureException ex) {\n    processingResultRepository.save(LedgerProcessingResult.failed(paymentId, ex.getReason().name()));\n    publishLedgerFailedAfterCommit(paymentId, ex.getReason().name());\n}`,
        },
        payload: {
          topic: "ledger.failed",
          paymentId,
          reason: failureReason,
          senderBalanceAfter: sender.balance,
          ledgerEntriesCreated: 0,
        },
      },
      ["accounts", "results", "infra"],
    );

    // Payment transitions to FAILED
    state.payments[0].status = "FAILED";
    state.payments[0].failureReason = failureReason;
    state.infra.activeTopic = "payments.failed";

    pushStep(
      {
        title: "Payment Saga Finalizes Status = FAILED",
        activeNode: "payment-service",
        fromNode: "kafka",
        toNode: "payment-service",
        httpOrTopicLabel: "Topic: payments.failed",
        outcome: "error",
        summary: `PaymentService consumed ledger.failed, validated PROCESSING → FAILED in PaymentStateMachine, stored failureReason=${failureReason}, and emitted payments.failed.`,
        whyItMatters:
          "Terminal-state protection ensures late or duplicate events cannot flip a FAILED payment back to PROCESSING or COMPLETED.",
        purpose:
          "Close the Payment Saga in FAILED state and broadcast payments.failed so downstream observers learn why it stopped.",
        realWorldExample:
          "Updating your order tracker from 'Processing' to 'Failed — Insufficient Balance' and locking that final status so old messages can't overwrite it.",
        narrationKey: "payment-failed",
        happyExpectation: "On ledger.completed, Payment transitions PROCESSING → COMPLETED.",
        edgeCaseExpectation: "On ledger.failed, Payment locks terminal FAILED status and ignores duplicate events.",
        codeRef: {
          file: "payment-service/.../PaymentService.java",
          method: "handleLedgerFailed(LedgerFailedEvent event)",
          snippet: `paymentStateMachine.transition(payment, PaymentStatus.FAILED);\npayment.setFailureReason(event.getReason());\npaymentRepository.save(payment);\npaymentEventProducer.sendPaymentFailed(...);`,
        },
        payload: {
          paymentId,
          status: "FAILED",
          failureReason,
          publishedTopic: "payments.failed",
        },
      },
      ["payments", "infra"],
    );

    // Notification persisted for failure
    state.notifications.push({
      id: "notif-0001",
      paymentId,
      userId: sender.ownerId,
      type: "PAYMENT_FAILED",
      channel: "MOCK",
      status: "SENT",
      message: `Payment failed: ${failureReason}`,
    });
    state.infra.activeTopic = null;

    pushStep(
      {
        title: "Notification Service Persists Failure Alert",
        activeNode: "notification-service",
        fromNode: "kafka",
        toNode: "notification-service",
        httpOrTopicLabel: "notification_db",
        outcome: "warning",
        summary: `NotificationService consumed payments.failed, verified no duplicate (paymentId, PAYMENT_FAILED) exists, and saved a SENT mock notification.`,
        whyItMatters:
          "Unique DB constraint + existsByPaymentIdAndType prevents spamming users if Kafka redelivers payments.failed.",
        purpose:
          "Persist an idempotent user alert explaining why the transfer did not go through.",
        realWorldExample:
          "Sending one clear push notification ('Payment failed: Insufficient Balance') and marking it sent so duplicate courier deliveries never send 3 alerts.",
        narrationKey: "notify-failed",
        happyExpectation: "Saves one PAYMENT_FAILED notification in notification_db (status=SENT).",
        edgeCaseExpectation: "Duplicate payments.failed deliveries are ignored via (paymentId, type) uniqueness.",
        codeRef: {
          file: "notification-service/.../NotificationService.java",
          method: "processFailed(PaymentFailedEvent event)",
          snippet: `createNotification(event.getPaymentId(), event.getSenderId(),\n    NotificationType.PAYMENT_FAILED,\n    "Payment failed: " + safeFailureReason(event.getReason()));`,
        },
        payload: {
          notificationId: "notif-0001",
          type: "PAYMENT_FAILED",
          status: "SENT",
          message: `Payment failed: ${failureReason}`,
        },
      },
      ["notifications", "infra"],
    );

    return steps;
  }

  // Successful transfer!
  sender.balance -= amount;
  receiver.balance += amount;
  state.ledgerEntries.push(
    {
      id: "le-debit-0001",
      paymentId,
      accountId: sender.id,
      accountOwner: sender.ownerName,
      entryType: "DEBIT",
      amount,
    },
    {
      id: "le-credit-0001",
      paymentId,
      accountId: receiver.id,
      accountOwner: receiver.ownerName,
      entryType: "CREDIT",
      amount,
    },
  );
  state.processingResults.push({
    paymentId,
    resultType: "PROCESSED",
    ledgerTransactionId: txId,
    failureReason: null,
  });
  state.infra.cachePrimed = false;
  state.infra.activeTopic = "ledger.completed";

  pushStep(
    {
      title: "Atomic Double-Entry Transfer & Cache Eviction",
      activeNode: "ledger-service",
      fromNode: "ledger-service",
      toNode: "postgres",
      httpOrTopicLabel: "DEBIT + CREDIT committed",
      outcome: "success",
      summary: `Debited ${sender.ownerName.split(" ")[0]} (${sender.balance + amount} → ${sender.balance}), credited ${receiver.ownerName.split(" ")[0]} (${receiver.balance - amount} → ${receiver.balance}), inserted 1 DEBIT + 1 CREDIT entry, saved PROCESSED result, evicted Redis cache after commit, and emitted ledger.completed.`,
      whyItMatters:
        "Every balance change is backed by an immutable double-entry pair inside one PostgreSQL transaction, and Redis cache eviction runs via TransactionSynchronization only after commit.",
      purpose:
        "Move money atomically using double-entry bookkeeping (1 DEBIT + 1 CREDIT) and record the result so duplicate Kafka messages never double-debit.",
      realWorldExample:
        "Moving ₹2,000 from Alice's jar to Bob's jar while writing '-₹2,000' and '+₹2,000' on the permanent ledger page in one unbroken motion.",
      narrationKey: "ledger-double-entry",
      happyExpectation: "Debits sender, credits receiver, inserts DEBIT+CREDIT, evicts cache, emits ledger.completed.",
      edgeCaseExpectation: "Duplicate Kafka delivery hits ledger_processing_results and republishes without re-debiting.",
      codeRef: {
        file: "ledger-service/.../LedgerService.java",
        method: "executeTransfer & processTransfer",
        snippet: `applyBalanceChanges(sender, receiver, event.getAmount());\nUUID ledgerTxId = createDoubleEntry(event, sender, receiver);\nsaveProcessedResult(paymentId, ledgerTxId);\nevictLedgerCachesAfterCommit(senderId, receiverId);\npublishLedgerCompletedAfterCommit(paymentId, ledgerTxId);`,
      },
      payload: {
        topic: "ledger.completed",
        paymentId,
        ledgerTransactionId: txId,
        entries: [
          { type: "DEBIT", accountId: sender.id, amount },
          { type: "CREDIT", accountId: receiver.id, amount },
        ],
      },
    },
    ["accounts", "ledger", "results", "infra", "reconciliation"],
  );

  // Step 8: Payment transitions PROCESSING -> COMPLETED
  state.payments[0].status = "COMPLETED";
  state.infra.activeTopic = "payments.completed";

  pushStep(
    {
      title: "Payment Saga Transitions PROCESSING → COMPLETED",
      activeNode: "payment-service",
      fromNode: "kafka",
      toNode: "payment-service",
      httpOrTopicLabel: "Topic: payments.completed",
      outcome: "success",
      summary:
        "PaymentService consumed ledger.completed, checked terminal-state safety, moved status from PROCESSING → COMPLETED, and published payments.completed.",
      whyItMatters:
        "PaymentService never mutates money itself; it updates payment status only upon authoritative Ledger confirmation.",
      purpose:
        "Transition the payment from PROCESSING to COMPLETED once Ledger confirms the funds moved, then publish payments.completed.",
      realWorldExample:
        "Like a checkout counter marking your invoice 'PAID' only after the accounting vault sends back a stamped confirmation slip.",
      narrationKey: "payment-completed",
      happyExpectation: "Transitions Payment PROCESSING → COMPLETED and publishes payments.completed.",
      edgeCaseExpectation: "Duplicate or out-of-order ledger events are safely ignored once terminal.",
      codeRef: {
        file: "payment-service/.../PaymentService.java",
        method: "handleLedgerCompleted(LedgerCompletedEvent event)",
        snippet: `if (payment.getStatus() == PaymentStatus.COMPLETED) return;\npaymentStateMachine.transition(payment, PaymentStatus.COMPLETED);\npaymentRepository.save(payment);\npaymentEventProducer.sendPaymentCompleted(...);`,
      },
      payload: {
        paymentId,
        status: "COMPLETED",
        publishedTopic: "payments.completed",
      },
    },
    ["payments", "infra"],
  );

  // Step 9: Notification Service persists notification
  state.notifications.push({
    id: "notif-0001",
    paymentId,
    userId: sender.ownerId,
    type: "PAYMENT_COMPLETED",
    channel: "MOCK",
    status: "SENT",
    message: "Payment completed successfully",
  });
  state.infra.activeTopic = null;

  pushStep(
    {
      title: "Notification Persisted & Reconciliation Healthy",
      activeNode: "notification-service",
      fromNode: "kafka",
      toNode: "notification-service",
      httpOrTopicLabel: "notification_db · RECONCILED",
      outcome: "success",
      summary:
        "NotificationService saved PAYMENT_COMPLETED (SENT) in notification_db. LedgerReconciliationService verifies openingBalance + credits - debits == actualBalance across every account (HEALTHY).",
      whyItMatters:
        "Completes the asynchronous Saga cleanly while reconciliation continuously proves accounting integrity.",
      purpose:
        "Save the final customer notification and prove with math that every account balance matches its opening balance plus credits minus debits.",
      realWorldExample:
        "Sending the 'Money Sent!' receipt and doing an end-of-day audit: starting cash + money in - money out equals what's in the drawer.",
      narrationKey: "notify-completed",
      happyExpectation: "Saves PAYMENT_COMPLETED alert and reconciliation confirms HEALTHY (DEBIT == CREDIT).",
      edgeCaseExpectation: "Any balance drift triggers RECONCILIATION_MISMATCH metric and error alert.",
      codeRef: {
        file: "ledger-service/.../LedgerReconciliationService.java",
        method: "reconcileAccount(UUID accountId)",
        snippet: `BigDecimal expected = openingBalance.add(credits).subtract(debits);\nReconciliationStatus status = actualBalance.compareTo(expected) == 0\n    ? ReconciliationStatus.HEALTHY : ReconciliationStatus.RECONCILIATION_MISMATCH;`,
      },
      payload: {
        notification: {
          id: "notif-0001",
          type: "PAYMENT_COMPLETED",
          status: "SENT",
        },
        reconciliation: "ALL_ACCOUNTS_HEALTHY",
      },
    },
    ["notifications", "reconciliation", "infra"],
  );

  // Optional Idempotency Retries
  if (config.duplicateRetry) {
    pushStep({
      title: "Idempotent Retry (Same Key + Same Payload)",
      activeNode: "payment-service",
      fromNode: "client",
      toNode: "payment-service",
      httpOrTopicLabel: "200 OK · Replay",
      outcome: "success",
      summary: `Client retried with idempotencyKey="${idempotencyKey}" and identical payload (${amount} ${config.currency}). PaymentService.sameOperation() matched all fields and returned existing paymentId=${paymentId} without creating a new Outbox event or debiting again.`,
      whyItMatters:
        "Clients safely retry timed-out HTTP requests without worrying about double charges.",
      purpose:
        "Return the already-created payment immediately when an identical retry arrives with the same idempotencyKey.",
      realWorldExample:
        "Tapping 'Submit' twice because Wi-Fi blinked: the server says 'Already got order #pay-9a4c, here is your existing receipt' instead of charging again.",
      narrationKey: "idempotent-replay",
      happyExpectation: "Same idempotencyKey + identical payload returns existing Payment (200 OK).",
      edgeCaseExpectation: "Zero new outbox events or double charges occur across network retries.",
      codeRef: {
        file: "payment-service/.../PaymentService.java",
        method: "resolveExistingPayment & sameOperation",
        snippet: `if (!sameOperation(existing, request)) {\n    throw new IdempotencyKeyReusedException(request.getIdempotencyKey());\n}\nreturn toResponse(existing);`,
      },
      payload: {
        httpStatus: 200,
        replayedPaymentId: paymentId,
        newOutboxEventsCreated: 0,
        newLedgerEntriesCreated: 0,
      },
    });
  }

  if (
    config.mismatchRetryAmount !== undefined &&
    config.mismatchRetryAmount !== amount
  ) {
    pushStep({
      title: "Idempotency Conflict (Same Key + Different Payload → 409)",
      activeNode: "payment-service",
      fromNode: "client",
      toNode: "payment-service",
      httpOrTopicLabel: "409 IDEMPOTENCY_KEY_REUSED",
      outcome: "error",
      summary: `A request reused idempotencyKey="${idempotencyKey}" with amount=${config.mismatchRetryAmount} instead of ${amount}. sameOperation() returned false and threw IdempotencyKeyReusedException (HTTP 409 Conflict).`,
      whyItMatters:
        "Prevents silent parameter tampering or accidental reuse of an old idempotency key for a different payment.",
      purpose:
        "Reject requests that reuse an old idempotencyKey with different sender, receiver, amount, or currency (HTTP 409 Conflict).",
      realWorldExample:
        "Trying to reuse yesterday's coffee receipt number to buy a ₹9,999 espresso machine—the register flags a mismatch and rejects it.",
      narrationKey: "idempotent-conflict",
      happyExpectation: "Unique new payments use a fresh idempotencyKey and succeed normally.",
      edgeCaseExpectation: "Reusing an existing key with changed amount/parties throws 409 IDEMPOTENCY_KEY_REUSED.",
      codeRef: {
        file: "payment-service/.../PaymentService.java",
        method: "sameOperation(Payment existing, CreatePaymentRequest request)",
        snippet: `return Objects.equals(existing.getSenderId(), request.getSenderId())\n    && Objects.equals(existing.getReceiverId(), request.getReceiverId())\n    && existing.getAmount().compareTo(request.getAmount()) == 0\n    && Objects.equals(existing.getCurrency(), request.getCurrency());`,
      },
      payload: {
        httpStatus: 409,
        error: "IDEMPOTENCY_KEY_REUSED",
        expectedAmount: amount,
        receivedAmount: config.mismatchRetryAmount,
      },
    });
  }

  return steps;
}

export function buildScenarioSteps(scenarioId: ScenarioId): WorkflowStep[] {
  switch (scenarioId) {
    case "happy-path":
      return buildCustomTransferSteps({
        senderKey: "alice",
        receiverKey: "bob",
        amount: 2000,
        currency: "INR",
        idempotencyKey: "demo-payment-001",
        redisOnline: true,
        kafkaOnline: true,
        spoofSenderHeader: false,
        duplicateRetry: false,
      });

    case "insufficient-balance":
      return buildCustomTransferSteps({
        senderKey: "alice",
        receiverKey: "bob",
        amount: 15000,
        currency: "INR",
        idempotencyKey: "pay-insufficient-001",
        redisOnline: true,
        kafkaOnline: true,
        spoofSenderHeader: false,
        duplicateRetry: false,
      });

    case "idempotency":
      return buildCustomTransferSteps({
        senderKey: "alice",
        receiverKey: "bob",
        amount: 1500,
        currency: "INR",
        idempotencyKey: "pay-idem-001",
        redisOnline: true,
        kafkaOnline: true,
        spoofSenderHeader: false,
        duplicateRetry: true,
        mismatchRetryAmount: 9999,
      });

    case "kafka-outage":
      return buildCustomTransferSteps({
        senderKey: "alice",
        receiverKey: "bob",
        amount: 1200,
        currency: "INR",
        idempotencyKey: "pay-kafka-outage-001",
        redisOnline: true,
        kafkaOnline: false,
        spoofSenderHeader: false,
        duplicateRetry: false,
      });

    case "spoofed-header":
      return buildCustomTransferSteps({
        senderKey: "alice",
        receiverKey: "bob",
        amount: 2000,
        currency: "INR",
        idempotencyKey: "pay-spoof-001",
        redisOnline: true,
        kafkaOnline: true,
        spoofSenderHeader: true,
        duplicateRetry: false,
      });

    case "concurrent-double-spend":
      return buildConcurrentDoubleSpendSteps();

    case "redis-outage":
      return buildRedisOutageSteps();

    case "stuck-recovery":
      return buildStuckRecoverySteps();

    default:
      return buildScenarioSteps("happy-path");
  }
}

function buildConcurrentDoubleSpendSteps(): WorkflowStep[] {
  const steps: WorkflowStep[] = [];
  const state = createInitialState(1000);
  const alice = state.accounts[0];
  const bob = state.accounts[1];

  const push = (
    step: Omit<WorkflowStep, "stepNumber" | "id" | "snapshot">,
    changed: SystemSnapshot["changedTables"] = [],
  ) => {
    const stepNumber = steps.length + 1;
    steps.push({
      ...step,
      id: `step-${stepNumber}`,
      stepNumber,
      snapshot: cloneSnapshot(state, changed),
    });
  };

  state.payments.push(
    {
      id: "pay-race-A",
      senderId: alice.ownerId,
      receiverId: bob.ownerId,
      amount: 800,
      currency: "INR",
      status: "PROCESSING",
      idempotencyKey: "race-A",
      failureReason: null,
      recoveryAttemptCount: 0,
    },
    {
      id: "pay-race-B",
      senderId: alice.ownerId,
      receiverId: bob.ownerId,
      amount: 800,
      currency: "INR",
      status: "PROCESSING",
      idempotencyKey: "race-B",
      failureReason: null,
      recoveryAttemptCount: 0,
    },
  );

  push(
    {
      title: "Two Concurrent ₹800 Payments Arrive for ₹1,000 Balance",
      activeNode: "kafka",
      fromNode: "payment-service",
      toNode: "kafka",
      httpOrTopicLabel: "payments.created (×2)",
      outcome: "warning",
      summary:
        "Alice has ₹1,000. Two separate idempotency keys (race-A and race-B) each initiate a ₹800 transfer to Bob at the exact same millisecond.",
      whyItMatters:
        "Without database-level pessimistic locking, both threads could read balance=1000 simultaneously and spend ₹1,600 total.",
      purpose:
        "Demonstrate a classic race condition where two valid ₹800 payments compete for the same ₹1,000 balance.",
      realWorldExample:
        "Two people swiping linked debit cards at the exact same second when only ₹1,000 is left in the joint account.",
      narrationKey: "race-arrive",
      happyExpectation: "Single payment within balance completes with 1 DEBIT + 1 CREDIT pair.",
      edgeCaseExpectation: "Two concurrent ₹800 spends on ₹1,000 balance must serialize so only one succeeds.",
      codeRef: {
        file: "payment-service/.../PaymentCreationService.java",
        method: "createNewPayment",
        snippet:
          "// Both requests have unique idempotencyKeys, so both enter PROCESSING",
      },
      payload: {
        aliceBalance: 1000,
        paymentA: { id: "pay-race-A", amount: 800 },
        paymentB: { id: "pay-race-B", amount: 800 },
      },
    },
    ["payments"],
  );

  alice.locked = true;
  bob.locked = true;
  push(
    {
      title: "Consumer Thread 1 Acquires FOR UPDATE Locks (Thread 2 Waits)",
      activeNode: "ledger-service",
      fromNode: "kafka",
      toNode: "ledger-service",
      httpOrTopicLabel: "PostgreSQL Row Lock",
      outcome: "info",
      summary:
        "Thread 1 (pay-race-A) acquires row locks on Alice then Bob via findByOwnerIdForUpdate. Thread 2 (pay-race-B) blocks at PostgreSQL waiting for the lock.",
      whyItMatters:
        "Redis is never trusted for concurrency correctness. PostgreSQL row locks serialize concurrent mutations on the same accounts.",
      purpose:
        "Force concurrent transfers on the same account to line up one-by-one inside PostgreSQL using SELECT ... FOR UPDATE.",
      realWorldExample:
        "One person holds the physical vault key at a time—the second cashier has to wait outside the vault door until the first finishes.",
      narrationKey: "race-lock",
      happyExpectation: "Thread 1 acquires row locks cleanly and proceeds to balance validation.",
      edgeCaseExpectation: "Thread 2 blocks at PostgreSQL FOR UPDATE until Thread 1 commits or rolls back.",
      codeRef: {
        file: "ledger-service/.../LedgerService.java",
        method: "findAndLockAccount(UUID ownerId)",
        snippet: `return accountRepository.findByOwnerIdForUpdate(ownerId)\n    .orElseThrow(() -> new TransferFailureException(ACCOUNT_NOT_FOUND));`,
      },
      payload: {
        thread1: "LOCKED (Alice, Bob)",
        thread2: "BLOCKED waiting on Alice row lock",
      },
    },
    ["accounts"],
  );

  alice.balance = 200;
  bob.balance = 5800;
  alice.locked = false;
  bob.locked = false;
  state.ledgerEntries.push(
    {
      id: "le-race-1",
      paymentId: "pay-race-A",
      accountId: alice.id,
      accountOwner: alice.ownerName,
      entryType: "DEBIT",
      amount: 800,
    },
    {
      id: "le-race-2",
      paymentId: "pay-race-A",
      accountId: bob.id,
      accountOwner: bob.ownerName,
      entryType: "CREDIT",
      amount: 800,
    },
  );
  state.processingResults.push({
    paymentId: "pay-race-A",
    resultType: "PROCESSED",
    ledgerTransactionId: "ltx-race-A",
    failureReason: null,
  });
  state.payments[0].status = "COMPLETED";

  push(
    {
      title: "Payment A Commits (₹1,000 → ₹200) & Releases Locks",
      activeNode: "postgres",
      fromNode: "ledger-service",
      toNode: "postgres",
      httpOrTopicLabel: "COMMIT pay-race-A",
      outcome: "success",
      summary:
        "Payment A validates 1000 ≥ 800, debits Alice to ₹200, credits Bob to ₹5,800, writes DEBIT+CREDIT, and commits—releasing the row locks.",
      whyItMatters:
        "Once Thread 1 commits, Thread 2 reads the committed balance of ₹200 rather than stale ₹1,000.",
      purpose:
        "Commit the first ₹800 transfer atomically and update the visible balance to ₹200 before the second thread can read it.",
      realWorldExample:
        "Cashier #1 withdraws ₹800, updates the chalkboard from ₹1,000 to ₹200, and hands the vault key to Cashier #2.",
      narrationKey: "race-commit",
      happyExpectation: "Payment A commits ₹1,000 → ₹200 and releases locks for waiting transactions.",
      edgeCaseExpectation: "Even if Thread 1 crashed, DB rolls back atomically so Thread 2 sees clean ₹1,000.",
      codeRef: {
        file: "ledger-service/.../LedgerService.java",
        method: "executeTransfer",
        snippet: `validateBalances(sender, receiver, event.getAmount());\napplyBalanceChanges(sender, receiver, event.getAmount());\ncreateDoubleEntry(event, sender, receiver);`,
      },
      payload: {
        completedPayment: "pay-race-A",
        aliceBalance: 200,
        bobBalance: 5800,
      },
    },
    ["accounts", "ledger", "results", "payments", "reconciliation"],
  );

  state.processingResults.push({
    paymentId: "pay-race-B",
    resultType: "FAILED",
    ledgerTransactionId: null,
    failureReason: "INSUFFICIENT_BALANCE",
  });
  state.payments[1].status = "FAILED";
  state.payments[1].failureReason = "INSUFFICIENT_BALANCE";

  push(
    {
      title: "Payment B Sees ₹200 Balance & Fails Safely",
      activeNode: "ledger-service",
      fromNode: "ledger-service",
      toNode: "payment-service",
      httpOrTopicLabel: "INSUFFICIENT_BALANCE",
      outcome: "error",
      summary:
        "Thread 2 acquires the lock, reads Alice's newly committed balance (₹200 < ₹800), and rejects Payment B with INSUFFICIENT_BALANCE. Zero negative balance, zero double-spend!",
      whyItMatters:
        "Exactly one ₹800 transfer succeeded; reconciliation remains 100% HEALTHY.",
      purpose:
        "Guarantee zero negative balances and zero double-spending even under simultaneous traffic.",
      realWorldExample:
        "Cashier #2 sees ₹200 on the chalkboard, refuses the second ₹800 withdrawal, and prevents the account from going to -₹600.",
      narrationKey: "race-reject",
      happyExpectation: "Balances with enough funds succeed sequentially.",
      edgeCaseExpectation: "Payment B sees ₹200 < ₹800 and fails with INSUFFICIENT_BALANCE (no negative balance).",
      codeRef: {
        file: "ledger-service/.../LedgerService.java",
        method: "validateBalances",
        snippet: `if (sender.getBalance().compareTo(amount) < 0) {\n    throw new TransferFailureException(TransferFailureReason.INSUFFICIENT_BALANCE);\n}`,
      },
      payload: {
        rejectedPayment: "pay-race-B",
        reason: "INSUFFICIENT_BALANCE",
        finalAliceBalance: 200,
      },
    },
    ["results", "payments", "reconciliation"],
  );

  return steps;
}

function buildRedisOutageSteps(): WorkflowStep[] {
  const steps: WorkflowStep[] = [];
  const state = createInitialState(10000);
  state.infra.redisOnline = false;
  state.infra.cachePrimed = false;

  const push = (
    step: Omit<WorkflowStep, "stepNumber" | "id" | "snapshot">,
    changed: SystemSnapshot["changedTables"] = [],
  ) => {
    const stepNumber = steps.length + 1;
    steps.push({
      ...step,
      id: `step-${stepNumber}`,
      stepNumber,
      snapshot: cloneSnapshot(state, changed),
    });
  };

  push(
    {
      title: "Redis Becomes Unreachable",
      activeNode: "redis",
      fromNode: "redis",
      toNode: "redis",
      httpOrTopicLabel: "Redis DOWN",
      outcome: "warning",
      summary:
        "Redis crashes or becomes network-partitioned. Both API Gateway rate limiting and Ledger read caching use Redis.",
      whyItMatters:
        "The system explicitly separates safety-critical rate limiting (fail closed) from read optimization caching (fall back to PostgreSQL).",
      purpose:
        "Show how the architecture applies different failure policies depending on whether Redis is protecting writes or caching reads.",
      realWorldExample:
        "If the building's badge reader breaks, you lock the vault door (safety) but still let managers read printed reports (availability).",
      narrationKey: "redis-down-split",
      happyExpectation: "With Redis UP, Gateway rate-limits writes and Ledger caches read queries.",
      edgeCaseExpectation: "With Redis DOWN, payment writes fail closed (503) while ledger reads fall back to DB.",
      codeRef: {
        file: "api-gateway/.../RedisRateLimitAvailabilityFilter.java",
        method: "filter",
        snippet:
          "// Redis protects /api/payments/** rate limiting (fail-closed)\n// LedgerService uses Redis only for non-authoritative read caching",
      },
      payload: { redisOnline: false },
    },
    ["infra"],
  );

  push({
    title: "Payment Write Request Fails Closed (503)",
    activeNode: "api-gateway",
    fromNode: "client",
    toNode: "api-gateway",
    httpOrTopicLabel: "503 SERVICE_UNAVAILABLE",
    outcome: "error",
    summary:
      "POST /api/payments/pay reaches RedisRateLimitAvailabilityFilter. Its 2s Redis PING times out, so Gateway returns HTTP 503 immediately without forwarding to PaymentService.",
    whyItMatters:
      "Prevents unlimited unthrottled payment creation during a Redis outage.",
    purpose:
      "Reject unprotected payment submissions with HTTP 503 whenever rate-limit enforcement is offline.",
    realWorldExample:
      "No badge check = no money transfers allowed until the gatekeeper system is back up.",
    narrationKey: "redis-outage-503",
    happyExpectation: "Healthy Redis allows rate-limited /api/payments/** calls through.",
    edgeCaseExpectation: "Unreachable Redis triggers immediate 503 SERVICE_UNAVAILABLE without hitting PaymentService.",
    codeRef: {
      file: "api-gateway/.../RedisRateLimitAvailabilityFilter.java",
      method: "filter",
      snippet: `exchange.getResponse().setStatusCode(HttpStatus.SERVICE_UNAVAILABLE);\nreturn exchange.getResponse().setComplete();`,
    },
    payload: {
      request: "POST /api/payments/pay",
      status: 503,
      action: "FAIL_CLOSED",
    },
  });

  push({
    title: "Ledger Read Query Falls Back to PostgreSQL (200 OK)",
    activeNode: "ledger-service",
    fromNode: "api-gateway",
    toNode: "ledger-service",
    httpOrTopicLabel: "200 OK · DB Fallback",
    outcome: "success",
    summary:
      "GET /api/ledger/my-entries is NOT blocked by Redis outage. LedgerCacheErrorHandler catches the Redis connection error and executes the @Cacheable query directly against PostgreSQL.",
    whyItMatters:
      "Users can still view balances and transaction history even when Redis cache is down.",
    purpose:
      "Keep read endpoints online during a Redis outage by transparently querying PostgreSQL instead.",
    realWorldExample:
      "The quick-lookup whiteboard is missing, so the teller simply opens the main filing cabinet (PostgreSQL) and still answers your question.",
    narrationKey: "ledger-db-fallback",
    happyExpectation: "Cache hits serve ledger entries directly from Redis.",
    edgeCaseExpectation: "Redis failure is caught by LedgerCacheErrorHandler and reads transparently from PostgreSQL.",
    codeRef: {
      file: "ledger-service/.../LedgerCacheErrorHandler.java",
      method: "handleCacheGetError",
      snippet: `// Log cache failure and allow Spring @Cacheable method to read from PostgreSQL\nlog.warn("Redis cache unavailable, falling back to PostgreSQL read");`,
    },
    payload: {
      request: "GET /api/ledger/my-entries",
      status: 200,
      source: "POSTGRESQL_FALLBACK",
    },
  });

  return steps;
}

function buildStuckRecoverySteps(): WorkflowStep[] {
  const steps: WorkflowStep[] = [];
  const state = createInitialState(10000);
  const alice = state.accounts[0];
  const bob = state.accounts[1];

  alice.balance = 8000;
  bob.balance = 7000;
  state.payments.push({
    id: "pay-stuck-001",
    senderId: alice.ownerId,
    receiverId: bob.ownerId,
    amount: 2000,
    currency: "INR",
    status: "PROCESSING",
    idempotencyKey: "stuck-key-001",
    failureReason: null,
    recoveryAttemptCount: 0,
  });
  state.outboxEvents.push({
    id: "outbox-stuck-001",
    aggregateId: "pay-stuck-001",
    eventType: "PAYMENT_CREATED",
    published: true,
    attemptCount: 1,
    lastError: null,
  });
  state.ledgerEntries.push(
    {
      id: "le-stuck-1",
      paymentId: "pay-stuck-001",
      accountId: alice.id,
      accountOwner: alice.ownerName,
      entryType: "DEBIT",
      amount: 2000,
    },
    {
      id: "le-stuck-2",
      paymentId: "pay-stuck-001",
      accountId: bob.id,
      accountOwner: bob.ownerName,
      entryType: "CREDIT",
      amount: 2000,
    },
  );
  state.processingResults.push({
    paymentId: "pay-stuck-001",
    resultType: "PROCESSED",
    ledgerTransactionId: "ltx-stuck-999",
    failureReason: null,
  });

  const push = (
    step: Omit<WorkflowStep, "stepNumber" | "id" | "snapshot">,
    changed: SystemSnapshot["changedTables"] = [],
  ) => {
    const stepNumber = steps.length + 1;
    steps.push({
      ...step,
      id: `step-${stepNumber}`,
      stepNumber,
      snapshot: cloneSnapshot(state, changed),
    });
  };

  push({
    title: "Payment Stuck in PROCESSING After Lost Kafka Event",
    activeNode: "payment-service",
    fromNode: "ledger-service",
    toNode: "payment-service",
    httpOrTopicLabel: "AGE > 300s",
    outcome: "warning",
    summary:
      "Ledger already debited Alice (₹10k → ₹8k) and credited Bob (₹5k → ₹7k), but ledger.completed was dropped before PaymentService updated its status. Payment remains PROCESSING past the 300s timeout.",
    whyItMatters:
      "Blindly marking timed-out payments FAILED would lie to the user when money actually moved!",
    purpose:
      "Detect payments stuck in PROCESSING past the timeout window without jumping to wrong conclusions.",
    realWorldExample:
      "The courier never returned with the confirmation slip, so the payment desk marks it 'Pending check' instead of wrongly telling you it failed.",
    narrationKey: "stuck-detected",
    happyExpectation: "Normally ledger.completed arrives via Kafka and finishes the payment in milliseconds.",
    edgeCaseExpectation: "If event is lost past 300s timeout, StuckPaymentRecoveryJob picks it up for verification.",
    codeRef: {
      file: "payment-service/.../StuckPaymentRecoveryService.java",
      method: "recoverStuckPayments()",
      snippet: `List<Payment> payments = paymentRepository.findStuckPaymentsForRecovery(\n    processingCutoff, retryCutoff, properties.getBatchSize());`,
    },
    payload: {
      paymentId: "pay-stuck-001",
      paymentStatus: "PROCESSING",
      ledgerActualState: "PROCESSED",
    },
  });

  state.payments[0].recoveryAttemptCount = 1;
  push(
    {
      title: "Recovery Job Queries Ledger Internal Recovery API",
      activeNode: "ledger-service",
      fromNode: "payment-service",
      toNode: "ledger-service",
      httpOrTopicLabel: "GET /internal/recovery/payments/{id}",
      outcome: "info",
      summary:
        "StuckPaymentRecoveryService increments recoveryAttemptCount=1 and calls LedgerRecoveryController (authenticated with LEDGER_RECOVERY_INTERNAL_KEY). Ledger returns state=PROCESSED with ledgerTransactionId=ltx-stuck-999.",
      whyItMatters:
        "Ledger is the source of truth for money movement. If Ledger returns NOT_FOUND, Payment re-queues outbox; if max attempts exhaust with unknown state, Payment stays PROCESSING rather than falsely failing.",
      purpose:
        "Ask Ledger Service directly via an authenticated internal recovery endpoint what actually happened to the money.",
      realWorldExample:
        "The manager calls the vault room directly: 'Hey, did transaction pay-stuck-001 actually go through?' Vault confirms: 'Yes, already settled!'",
      narrationKey: "stuck-query-ledger",
      happyExpectation: "Ledger confirms PROCESSED with ledgerTransactionId so Payment recovers to COMPLETED.",
      edgeCaseExpectation: "If NOT_FOUND, outbox re-queues; if max attempts exhaust with unknown state, stays PROCESSING.",
      codeRef: {
        file: "payment-service/.../StuckPaymentRecoveryService.java",
        method: "recoverOne(Payment payment, LocalDateTime now)",
        snippet: `switch (ledgerResult.state()) {\n    case PROCESSED -> recoverCompleted(payment, ledgerResult, ageSeconds, attempt);\n    case FAILED    -> recoverKnownFailure(payment, ledgerResult, ageSeconds, attempt);\n    case NOT_FOUND -> recoverMissingLedgerResult(payment, ageSeconds, attempt);\n}`,
      },
      payload: {
        state: "PROCESSED",
        ledgerTransactionId: "ltx-stuck-999",
        recoveryAttemptCount: 1,
      },
    },
    ["payments"],
  );

  state.payments[0].status = "COMPLETED";
  state.notifications.push({
    id: "notif-stuck-1",
    paymentId: "pay-stuck-001",
    userId: alice.ownerId,
    type: "PAYMENT_COMPLETED",
    channel: "MOCK",
    status: "SENT",
    message: "Payment completed successfully",
  });

  push(
    {
      title: "Recovered to COMPLETED Without Re-Debiting",
      activeNode: "notification-service",
      fromNode: "payment-service",
      toNode: "notification-service",
      httpOrTopicLabel: "RECOVER_COMPLETED",
      outcome: "success",
      summary:
        "StuckPaymentRecoveryService invokes PaymentService.handleLedgerCompleted(), transitioning PROCESSING → COMPLETED, emitting payments.completed, and delivering the notification—with zero duplicate debits.",
      whyItMatters:
        "Closes the Saga gap safely while preserving double-entry accounting invariants.",
      purpose:
        "Finish the stuck Saga cleanly by syncing Payment status to COMPLETED and firing the missed notification without touching balances again.",
      realWorldExample:
        "The manager updates your receipt to 'Completed' and sends your confirmation SMS—without taking another ₹2,000 out of your account.",
      narrationKey: "stuck-recovered",
      happyExpectation: "Payment transitions to COMPLETED and emits payments.completed without re-debiting.",
      edgeCaseExpectation: "Idempotency guarantees balances and DEBIT/CREDIT entries remain untouched during recovery.",
      codeRef: {
        file: "payment-service/.../StuckPaymentRecoveryService.java",
        method: "recoverCompleted",
        snippet: `paymentService.handleLedgerCompleted(LedgerCompletedEvent.builder()\n    .paymentId(payment.getId())\n    .ledgerTransactionId(ledgerResult.ledgerTransactionId())\n    .build());`,
      },
      payload: {
        finalStatus: "COMPLETED",
        aliceBalance: 8000,
        bobBalance: 7000,
        ledgerEntriesCount: 2,
      },
    },
    ["payments", "notifications"],
  );

  return steps;
}
