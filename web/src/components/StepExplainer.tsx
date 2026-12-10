import { BookOpen, Code2, FileJson, Lightbulb } from "lucide-react";
import { WorkflowStep } from "../simulation/types";

interface StepExplainerProps {
  step: WorkflowStep;
  totalSteps: number;
}

const OUTCOME_STYLES = {
  info: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
  success: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  warning: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  error: "border-rose-500/40 bg-rose-500/10 text-rose-300",
};

export function StepExplainer({ step, totalSteps }: StepExplainerProps) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-slate-800 px-2.5 py-1 font-mono text-xs font-semibold text-cyan-300">
            Step {step.stepNumber} / {totalSteps}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${
              OUTCOME_STYLES[step.outcome]
            }`}
          >
            {step.outcome}
          </span>
        </div>
        <span className="font-mono text-xs text-slate-400">
          {step.codeRef.file}
        </span>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-white">{step.title}</h3>
        <div className="mt-2 flex items-start gap-2.5 text-sm leading-relaxed text-slate-200">
          <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
          <p>{step.summary}</p>
        </div>
      </div>

      <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-300">
          <Lightbulb className="h-3.5 w-3.5" />
          Why We Built It This Way
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-amber-100/90">
          {step.whyItMatters}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/90">
          <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-slate-300">
              <Code2 className="h-3.5 w-3.5 text-cyan-400" />
              Core Java Logic
            </span>
            <span className="truncate font-mono text-[11px] text-slate-400">
              {step.codeRef.method}
            </span>
          </div>
          <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed text-emerald-300">
            <code>{step.codeRef.snippet}</code>
          </pre>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/90">
          <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-slate-300">
              <FileJson className="h-3.5 w-3.5 text-violet-400" />
              Wire Payload / Event State
            </span>
            <span className="font-mono text-[11px] text-slate-400">JSON</span>
          </div>
          <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed text-slate-200">
            <code>{JSON.stringify(step.payload ?? {}, null, 2)}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
