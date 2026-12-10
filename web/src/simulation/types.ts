import { NarrationKey } from "./narrationCatalog";

export type ServiceNodeId =
  | "client"
  | "api-gateway"
  | "identity-service"
  | "payment-service"
  | "kafka"
  | "ledger-service"
  | "notification-service"
  | "redis"
  | "postgres";

export type StepOutcome = "info" | "success" | "warning" | "error";

export interface AccountRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  currency: string;
  balance: number;
  openingBalance: number;
  status: "ACTIVE" | "INACTIVE";
  locked?: boolean;
}

export interface PaymentRecord {
  id: string;
  senderId: string;
  receiverId: string;
  amount: number;
  currency: string;
  status: "CREATED" | "PROCESSING" | "COMPLETED" | "FAILED";
  idempotencyKey: string;
  failureReason: string | null;
  recoveryAttemptCount: number;
}

export interface OutboxRecord {
  id: string;
  aggregateId: string;
  eventType: string;
  published: boolean;
  attemptCount: number;
  lastError: string | null;
}

export interface LedgerEntryRecord {
  id: string;
  paymentId: string;
  accountId: string;
  accountOwner: string;
  entryType: "DEBIT" | "CREDIT";
  amount: number;
}

export interface LedgerProcessingResultRecord {
  paymentId: string;
  resultType: "PROCESSED" | "FAILED";
  ledgerTransactionId: string | null;
  failureReason: string | null;
}

export interface NotificationRecord {
  id: string;
  paymentId: string;
  userId: string;
  type: "PAYMENT_COMPLETED" | "PAYMENT_FAILED";
  channel: "MOCK";
  status: "SENT";
  message: string;
}

export interface ReconciliationSummary {
  accountId: string;
  ownerName: string;
  openingBalance: number;
  credits: number;
  debits: number;
  expectedBalance: number;
  actualBalance: number;
  status: "HEALTHY" | "RECONCILIATION_MISMATCH";
}

export interface InfraState {
  redisOnline: boolean;
  kafkaOnline: boolean;
  rateLimitTokens: number;
  rateLimitCapacity: number;
  cachePrimed: boolean;
  activeTopic: string | null;
}

export interface SystemSnapshot {
  accounts: AccountRecord[];
  payments: PaymentRecord[];
  outboxEvents: OutboxRecord[];
  ledgerEntries: LedgerEntryRecord[];
  processingResults: LedgerProcessingResultRecord[];
  notifications: NotificationRecord[];
  reconciliations: ReconciliationSummary[];
  infra: InfraState;
  changedTables: Array<
    | "accounts"
    | "payments"
    | "outbox"
    | "ledger"
    | "results"
    | "notifications"
    | "infra"
    | "reconciliation"
  >;
}

export interface CodeReference {
  file: string;
  method: string;
  snippet: string;
}

export interface WorkflowStep {
  id: string;
  stepNumber: number;
  title: string;
  activeNode: ServiceNodeId;
  fromNode?: ServiceNodeId;
  toNode?: ServiceNodeId;
  httpOrTopicLabel?: string;
  outcome: StepOutcome;
  summary: string;
  whyItMatters: string;
  purpose: string;
  realWorldExample: string;
  narrationKey: NarrationKey;
  avatarCue: "calm" | "analyze" | "brace" | "deflect" | "kamehameha";
  dangerLabel?: string;
  codeRef: CodeReference;
  payload?: Record<string, unknown>;
  snapshot: SystemSnapshot;
}

export type ScenarioId =
  | "happy-path"
  | "insufficient-balance"
  | "idempotency"
  | "concurrent-double-spend"
  | "kafka-outage"
  | "redis-outage"
  | "stuck-recovery"
  | "spoofed-header"
  | "custom";

export interface ScenarioDefinition {
  id: ScenarioId;
  label: string;
  shortLabel: string;
  badge: string;
  description: string;
  keyGuarantee: string;
}

export interface CustomSimulationConfig {
  senderKey: "alice" | "charlie";
  receiverKey: "bob" | "inactive" | "usd";
  amount: number;
  currency: "INR" | "USD";
  idempotencyKey: string;
  redisOnline: boolean;
  kafkaOnline: boolean;
  spoofSenderHeader: boolean;
  duplicateRetry: boolean;
  mismatchRetryAmount?: number;
}
