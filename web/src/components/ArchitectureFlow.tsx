import {
  Activity,
  ArrowRight,
  Bell,
  Database,
  Globe,
  KeyRound,
  Layers,
  Server,
  Shield,
  Zap,
} from "lucide-react";
import { InfraState, ServiceNodeId, StepOutcome } from "../simulation/types";

interface ArchitectureFlowProps {
  activeNode: ServiceNodeId;
  fromNode?: ServiceNodeId;
  toNode?: ServiceNodeId;
  label?: string;
  outcome: StepOutcome;
  infra: InfraState;
}

interface NodeCardMeta {
  id: ServiceNodeId;
  title: string;
  subtitle: string;
  portOrRole: string;
  icon: typeof Server;
}

const SPINE_NODES: NodeCardMeta[] = [
  {
    id: "client",
    title: "Client",
    subtitle: "Bearer JWT + Idempotency Key",
    portOrRole: "HTTP Caller",
    icon: Globe,
  },
  {
    id: "api-gateway",
    title: "API Gateway",
    subtitle: "JWT Filter · Rate Limit · CB",
    portOrRole: ":8081",
    icon: Shield,
  },
  {
    id: "payment-service",
    title: "Payment Service",
    subtitle: "Saga · Outbox · Recovery",
    portOrRole: ":8083",
    icon: Activity,
  },
  {
    id: "kafka",
    title: "Apache Kafka",
    subtitle: "At-least-once Event Bus",
    portOrRole: ":9092",
    icon: Zap,
  },
  {
    id: "ledger-service",
    title: "Ledger Service",
    subtitle: "Locks · Double-Entry · Reconcile",
    portOrRole: ":8084",
    icon: Layers,
  },
  {
    id: "notification-service",
    title: "Notification",
    subtitle: "Idempotent Alert Sink",
    portOrRole: ":8085",
    icon: Bell,
  },
];

const INFRA_NODES: NodeCardMeta[] = [
  {
    id: "identity-service",
    title: "Identity Service",
    subtitle: "JWT Issuance & RBAC",
    portOrRole: ":8082",
    icon: KeyRound,
  },
  {
    id: "redis",
    title: "Redis 7",
    subtitle: "Rate Limiter + Read Cache",
    portOrRole: ":6379",
    icon: Server,
  },
  {
    id: "postgres",
    title: "PostgreSQL 16",
    subtitle: "4 Isolated Service DBs",
    portOrRole: ":5432",
    icon: Database,
  },
];

function getRingClasses(
  nodeId: ServiceNodeId,
  activeNode: ServiceNodeId,
  fromNode: ServiceNodeId | undefined,
  toNode: ServiceNodeId | undefined,
  outcome: StepOutcome,
): string {
  const isActive = nodeId === activeNode;
  const isEndpoint = nodeId === fromNode || nodeId === toNode;

  if (isActive) {
    if (outcome === "error") {
      return "border-rose-500 bg-rose-950/50 shadow-[0_0_24px_rgba(244,63,94,0.28)]";
    }
    if (outcome === "warning") {
      return "border-amber-400 bg-amber-950/40 shadow-[0_0_24px_rgba(251,191,36,0.24)]";
    }
    if (outcome === "success") {
      return "border-emerald-400 bg-emerald-950/40 shadow-[0_0_24px_rgba(52,211,153,0.24)]";
    }
    return "border-cyan-400 bg-cyan-950/40 shadow-[0_0_24px_rgba(34,211,238,0.25)]";
  }

  if (isEndpoint) {
    return "border-cyan-500/50 bg-slate-900/90";
  }

  return "border-slate-800 bg-slate-900/60 opacity-80";
}

export function ArchitectureFlow({
  activeNode,
  fromNode,
  toNode,
  label,
  outcome,
  infra,
}: ArchitectureFlowProps) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Live Microservices &amp; Event Pipeline
          </h2>
          <p className="text-xs text-slate-400">
            Active service highlights on each step; arrows indicate the current HTTP call, DB commit, or Kafka message.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {label && (
            <span
              className={`rounded-full border px-2.5 py-1 font-mono font-medium ${
                outcome === "error"
                  ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                  : outcome === "warning"
                    ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                    : outcome === "success"
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-cyan-500/40 bg-cyan-500/15 text-cyan-300"
              }`}
            >
              {label}
            </span>
          )}
          <span
            className={`rounded-full border px-2.5 py-1 font-mono ${
              infra.redisOnline
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-rose-500/40 bg-rose-500/15 text-rose-300"
            }`}
          >
            Redis: {infra.redisOnline ? `UP (${infra.rateLimitTokens}/${infra.rateLimitCapacity} tok)` : "DOWN"}
          </span>
          <span
            className={`rounded-full border px-2.5 py-1 font-mono ${
              infra.kafkaOnline
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-amber-500/40 bg-amber-500/15 text-amber-300"
            }`}
          >
            Kafka: {infra.kafkaOnline ? "UP" : "OFFLINE"}
          </span>
        </div>
      </div>

      {/* Main horizontal spine */}
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-6">
        {SPINE_NODES.map((node, index) => {
          const Icon = node.icon;
          const isActive = node.id === activeNode;
          const nextNode = SPINE_NODES[index + 1];
          const edgeHot =
            nextNode &&
            ((fromNode === node.id && toNode === nextNode.id) ||
              (fromNode === nextNode.id && toNode === node.id));

          return (
            <div key={node.id} className="relative flex items-stretch">
              <div
                data-companion-target={isActive ? "active-service-node" : undefined}
                className={`flex w-full flex-col justify-between rounded-xl border p-3 transition-all duration-300 ${getRingClasses(
                  node.id,
                  activeNode,
                  fromNode,
                  toNode,
                  outcome,
                )} ${isActive ? "animate-pulse-flow" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="rounded-lg bg-slate-800/90 p-1.5 text-cyan-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                    {node.portOrRole}
                  </span>
                </div>
                <div className="mt-2.5">
                  <div className="text-xs font-semibold text-white">{node.title}</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-slate-400">
                    {node.subtitle}
                  </div>
                </div>
              </div>

              {index < SPINE_NODES.length - 1 && (
                <div className="hidden items-center justify-center px-0.5 md:flex">
                  <ArrowRight
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      edgeHot ? "text-cyan-400" : "text-slate-700"
                    }`}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Supporting Infrastructure Strip */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {INFRA_NODES.map((node) => {
          const Icon = node.icon;
          const isActive = node.id === activeNode;
          const isOffline =
            node.id === "redis" && !infra.redisOnline;

          return (
            <div
              key={node.id}
              data-companion-target={isActive ? "active-service-node" : undefined}
              className={`flex items-center justify-between rounded-xl border px-3 py-2.5 transition-all duration-300 ${getRingClasses(
                node.id,
                activeNode,
                fromNode,
                toNode,
                outcome,
              )}`}
            >
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-slate-800/90 p-1.5 text-slate-300">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                    {node.title}
                    {isOffline && (
                      <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] text-rose-300">
                        OFFLINE
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">{node.subtitle}</div>
                </div>
              </div>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                {node.portOrRole}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
