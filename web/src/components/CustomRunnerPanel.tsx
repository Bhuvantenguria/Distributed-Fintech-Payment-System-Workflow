import { Play, SlidersHorizontal } from "lucide-react";
import { CustomSimulationConfig } from "../simulation/types";

interface CustomRunnerPanelProps {
  config: CustomSimulationConfig;
  onChange: (next: CustomSimulationConfig) => void;
  onRun: () => void;
}

export function CustomRunnerPanel({
  config,
  onChange,
  onRun,
}: CustomRunnerPanelProps) {
  return (
    <section className="rounded-2xl border border-cyan-500/30 bg-slate-900/80 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
          <SlidersHorizontal className="h-4 w-4" />
          Custom Transaction &amp; Chaos Builder
        </div>
        <button
          type="button"
          onClick={onRun}
          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          Simulate Custom Flow
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1 text-xs text-slate-300">
          Sender
          <select
            value={config.senderKey}
            onChange={(e) =>
              onChange({
                ...config,
                senderKey: e.target.value as CustomSimulationConfig["senderKey"],
              })
            }
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
          >
            <option value="alice">Alice (₹10,000 ACTIVE INR)</option>
            <option value="charlie">Charlie (₹1,000 ACTIVE INR)</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-slate-300">
          Receiver
          <select
            value={config.receiverKey}
            onChange={(e) =>
              onChange({
                ...config,
                receiverKey: e.target.value as CustomSimulationConfig["receiverKey"],
              })
            }
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
          >
            <option value="bob">Bob (₹5,000 ACTIVE INR)</option>
            <option value="inactive">Frozen Merchant (INACTIVE)</option>
            <option value="usd">US Vendor (ACTIVE USD)</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-slate-300">
          Amount ({config.currency})
          <input
            type="number"
            min={1}
            value={config.amount}
            onChange={(e) =>
              onChange({
                ...config,
                amount: Number(e.target.value) || 1,
              })
            }
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white focus:border-cyan-500 focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs text-slate-300">
          Idempotency Key
          <input
            type="text"
            value={config.idempotencyKey}
            onChange={(e) =>
              onChange({ ...config, idempotencyKey: e.target.value })
            }
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white focus:border-cyan-500 focus:outline-none"
          />
        </label>
      </div>

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-300">
        <label className="flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={!config.redisOnline}
            onChange={(e) =>
              onChange({ ...config, redisOnline: !e.target.checked })
            }
            className="accent-rose-500"
          />
          Simulate Redis Down (503 Fail-Closed)
        </label>

        <label className="flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={!config.kafkaOnline}
            onChange={(e) =>
              onChange({ ...config, kafkaOnline: !e.target.checked })
            }
            className="accent-amber-500"
          />
          Simulate Kafka Outage + Outbox Recovery
        </label>

        <label className="flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={config.spoofSenderHeader}
            onChange={(e) =>
              onChange({ ...config, spoofSenderHeader: e.target.checked })
            }
            className="accent-rose-500"
          />
          Inject Spoofed X-USER-ID Header
        </label>

        <label className="flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={config.duplicateRetry}
            onChange={(e) =>
              onChange({ ...config, duplicateRetry: e.target.checked })
            }
            className="accent-cyan-500"
          />
          Append Idempotent Retry
        </label>
      </div>
    </section>
  );
}
