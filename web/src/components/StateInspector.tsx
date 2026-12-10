import { useState } from "react";
import { CheckCircle2, Lock, AlertTriangle } from "lucide-react";
import { useCompanion } from "../companion/CompanionContext";
import { SystemSnapshot } from "../simulation/types";

interface StateInspectorProps {
  snapshot: SystemSnapshot;
}

type TabKey =
  | "accounts"
  | "payments"
  | "outbox"
  | "ledger"
  | "results"
  | "reconciliation";

export function StateInspector({ snapshot }: StateInspectorProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("accounts");
  const { emitAction } = useCompanion();

  const tabs: Array<{
    key: TabKey;
    label: string;
    count: number;
    changed: boolean;
  }> = [
    {
      key: "accounts",
      label: "Accounts (ledger_db)",
      count: snapshot.accounts.length,
      changed: snapshot.changedTables.includes("accounts"),
    },
    {
      key: "payments",
      label: "Payments (payment_db)",
      count: snapshot.payments.length,
      changed: snapshot.changedTables.includes("payments"),
    },
    {
      key: "outbox",
      label: "Outbox Events",
      count: snapshot.outboxEvents.length,
      changed: snapshot.changedTables.includes("outbox"),
    },
    {
      key: "ledger",
      label: "Double-Entry Ledger",
      count: snapshot.ledgerEntries.length,
      changed: snapshot.changedTables.includes("ledger"),
    },
    {
      key: "results",
      label: "Deduplication & Notify",
      count: snapshot.processingResults.length + snapshot.notifications.length,
      changed:
        snapshot.changedTables.includes("results") ||
        snapshot.changedTables.includes("notifications"),
    },
    {
      key: "reconciliation",
      label: "Reconciliation",
      count: snapshot.reconciliations.length,
      changed: snapshot.changedTables.includes("reconciliation"),
    },
  ];

  const totalDebit = snapshot.ledgerEntries
    .filter((e) => e.entryType === "DEBIT")
    .reduce((sum, e) => sum + e.amount, 0);
  const totalCredit = snapshot.ledgerEntries
    .filter((e) => e.entryType === "CREDIT")
    .reduce((sum, e) => sum + e.amount, 0);

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Live Database &amp; Invariant Inspector
          </h2>
          <p className="text-xs text-slate-400">
            Pulsing cyan dots show tables mutated on the current step.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          DEBIT ({totalDebit}) == CREDIT ({totalCredit})
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-4 flex flex-wrap gap-1.5 border-b border-slate-800 pb-3">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            data-companion-target={
              tab.key === "ledger" ? "db-ledger-tab" : undefined
            }
            onClick={() => {
              setActiveTab(tab.key);
              if (tab.key === "ledger") {
                emitAction("ledger-tab-opened");
              }
            }}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              activeTab === tab.key
                ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200"
                : "border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200"
            }`}
          >
            {tab.changed && (
              <span className="h-2 w-2 rounded-full bg-cyan-400" title="Updated in this step" />
            )}
            <span>{tab.label}</span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto">
        {activeTab === "accounts" && (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 font-mono text-slate-400">
              <tr>
                <th className="py-2 pr-3">Account</th>
                <th className="py-2 pr-3">Owner</th>
                <th className="py-2 pr-3">Currency</th>
                <th className="py-2 pr-3">Opening</th>
                <th className="py-2 pr-3">Balance</th>
                <th className="py-2">Status / Lock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {snapshot.accounts.map((acc) => (
                <tr key={acc.id} className="hover:bg-slate-800/30">
                  <td className="py-2 pr-3 font-mono text-slate-300">{acc.id}</td>
                  <td className="py-2 pr-3 font-medium text-white">{acc.ownerName}</td>
                  <td className="py-2 pr-3 font-mono text-slate-300">{acc.currency}</td>
                  <td className="py-2 pr-3 font-mono text-slate-400">
                    {acc.openingBalance.toLocaleString()}
                  </td>
                  <td className="py-2 pr-3 font-mono font-semibold text-cyan-300">
                    {acc.balance.toLocaleString()}
                  </td>
                  <td className="py-2 flex items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                        acc.status === "ACTIVE"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {acc.status}
                    </span>
                    {acc.locked && (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                        <Lock className="h-3 w-3" /> FOR UPDATE
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === "payments" && (
          <DataEmptyGuard empty={snapshot.payments.length === 0} message="No payment rows inserted yet.">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 font-mono text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Payment ID</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2 pr-3">Idempotency Key</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Failure Reason</th>
                  <th className="py-2">Recovery Attempts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {snapshot.payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 pr-3 font-mono text-slate-200">{p.id}</td>
                    <td className="py-2 pr-3 font-mono text-white">
                      {p.amount.toLocaleString()} {p.currency}
                    </td>
                    <td className="py-2 pr-3 font-mono text-cyan-300">{p.idempotencyKey}</td>
                    <td className="py-2 pr-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="py-2 pr-3 font-mono text-rose-300">
                      {p.failureReason ?? "—"}
                    </td>
                    <td className="py-2 font-mono text-slate-300">
                      {p.recoveryAttemptCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataEmptyGuard>
        )}

        {activeTab === "outbox" && (
          <DataEmptyGuard empty={snapshot.outboxEvents.length === 0} message="No outbox_events rows yet.">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 font-mono text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Outbox ID</th>
                  <th className="py-2 pr-3">Aggregate (Payment)</th>
                  <th className="py-2 pr-3">Event Type</th>
                  <th className="py-2 pr-3">Published</th>
                  <th className="py-2 pr-3">Attempts</th>
                  <th className="py-2">Last Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {snapshot.outboxEvents.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2 pr-3 font-mono text-slate-200">{o.id}</td>
                    <td className="py-2 pr-3 font-mono text-slate-300">{o.aggregateId}</td>
                    <td className="py-2 pr-3 font-mono text-cyan-300">{o.eventType}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                          o.published
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {String(o.published)}
                      </span>
                    </td>
                    <td className="py-2 pr-3 font-mono text-slate-200">{o.attemptCount}</td>
                    <td className="py-2 font-mono text-rose-300">{o.lastError ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataEmptyGuard>
        )}

        {activeTab === "ledger" && (
          <DataEmptyGuard empty={snapshot.ledgerEntries.length === 0} message="No double-entry ledger rows created (0 DEBIT / 0 CREDIT).">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 font-mono text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Entry ID</th>
                  <th className="py-2 pr-3">Payment ID</th>
                  <th className="py-2 pr-3">Account</th>
                  <th className="py-2 pr-3">Entry Type</th>
                  <th className="py-2">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {snapshot.ledgerEntries.map((le) => (
                  <tr key={le.id}>
                    <td className="py-2 pr-3 font-mono text-slate-200">{le.id}</td>
                    <td className="py-2 pr-3 font-mono text-slate-300">{le.paymentId}</td>
                    <td className="py-2 pr-3 text-white">{le.accountOwner}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                          le.entryType === "DEBIT"
                            ? "bg-rose-500/15 text-rose-300"
                            : "bg-emerald-500/15 text-emerald-300"
                        }`}
                      >
                        {le.entryType}
                      </span>
                    </td>
                    <td className="py-2 font-mono font-semibold text-white">
                      {le.amount.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataEmptyGuard>
        )}

        {activeTab === "results" && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <h4 className="mb-2 font-mono text-xs font-semibold text-slate-300">
                ledger_processing_results (Deduplication)
              </h4>
              <DataEmptyGuard empty={snapshot.processingResults.length === 0} message="No processed results recorded yet.">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 font-mono text-slate-400">
                    <tr>
                      <th className="py-1.5 pr-2">Payment</th>
                      <th className="py-1.5 pr-2">Result</th>
                      <th className="py-1.5">Tx ID / Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {snapshot.processingResults.map((r) => (
                      <tr key={r.paymentId}>
                        <td className="py-1.5 pr-2 font-mono text-slate-200">{r.paymentId}</td>
                        <td className="py-1.5 pr-2">
                          <StatusBadge status={r.resultType} />
                        </td>
                        <td className="py-1.5 font-mono text-slate-300">
                          {r.ledgerTransactionId ?? r.failureReason ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </DataEmptyGuard>
            </div>

            <div>
              <h4 className="mb-2 font-mono text-xs font-semibold text-slate-300">
                notifications (notification_db)
              </h4>
              <DataEmptyGuard empty={snapshot.notifications.length === 0} message="No notifications persisted yet.">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 font-mono text-slate-400">
                    <tr>
                      <th className="py-1.5 pr-2">Type</th>
                      <th className="py-1.5 pr-2">Status</th>
                      <th className="py-1.5">Message</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {snapshot.notifications.map((n) => (
                      <tr key={n.id}>
                        <td className="py-1.5 pr-2 font-mono text-cyan-300">{n.type}</td>
                        <td className="py-1.5 pr-2">
                          <StatusBadge status={n.status} />
                        </td>
                        <td className="py-1.5 text-slate-200">{n.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </DataEmptyGuard>
            </div>
          </div>
        )}

        {activeTab === "reconciliation" && (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 font-mono text-slate-400">
              <tr>
                <th className="py-2 pr-3">Account</th>
                <th className="py-2 pr-3">Opening</th>
                <th className="py-2 pr-3">+ Credits</th>
                <th className="py-2 pr-3">- Debits</th>
                <th className="py-2 pr-3">Expected</th>
                <th className="py-2 pr-3">Actual</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {snapshot.reconciliations.map((r) => (
                <tr key={r.accountId}>
                  <td className="py-2 pr-3 font-medium text-white">{r.ownerName}</td>
                  <td className="py-2 pr-3 font-mono text-slate-300">
                    {r.openingBalance.toLocaleString()}
                  </td>
                  <td className="py-2 pr-3 font-mono text-emerald-300">
                    +{r.credits.toLocaleString()}
                  </td>
                  <td className="py-2 pr-3 font-mono text-rose-300">
                    -{r.debits.toLocaleString()}
                  </td>
                  <td className="py-2 pr-3 font-mono text-white">
                    {r.expectedBalance.toLocaleString()}
                  </td>
                  <td className="py-2 pr-3 font-mono text-cyan-300">
                    {r.actualBalance.toLocaleString()}
                  </td>
                  <td className="py-2">
                    {r.status === "HEALTHY" ? (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> HEALTHY
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] text-rose-300">
                        <AlertTriangle className="h-3 w-3" /> MISMATCH
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}

function StatusBadge({ status }: { status: string }) {
  const style =
    status === "COMPLETED" || status === "PROCESSED" || status === "SENT"
      ? "bg-emerald-500/15 text-emerald-300"
      : status === "FAILED"
        ? "bg-rose-500/15 text-rose-300"
        : "bg-amber-500/15 text-amber-300";

  return (
    <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${style}`}>
      {status}
    </span>
  );
}

function DataEmptyGuard({
  empty,
  message,
  children,
}: {
  empty: boolean;
  message: string;
  children: React.ReactNode;
}) {
  if (empty) {
    return (
      <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/50 py-6 text-center text-xs text-slate-400">
        {message}
      </div>
    );
  }
  return <>{children}</>;
}
