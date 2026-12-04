import { AlertTriangle, CheckCircle2, CircleMinus, ShieldAlert } from 'lucide-react';
import type { Signal, SignalStatus, Verdict } from '@/lib/types';
import { verdictTheme } from '@/lib/analyze';

const STATUS_ICON: Record<SignalStatus, typeof CheckCircle2> = {
  good: CheckCircle2,
  warning: AlertTriangle,
  critical: ShieldAlert,
  neutral: CircleMinus,
};

const STATUS_COLOR: Record<SignalStatus, string> = {
  good: 'text-emerald-400',
  warning: 'text-amber-400',
  critical: 'text-rose-400',
  neutral: 'text-slate-400',
};

const STATUS_BAR: Record<SignalStatus, string> = {
  good: 'bg-emerald-400',
  warning: 'bg-amber-400',
  critical: 'bg-rose-400',
  neutral: 'bg-slate-400',
};

export function ScoreGauge({ score, verdict }: { score: number; verdict: Verdict }) {
  const theme = verdictTheme(verdict);
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const dash = (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-48 w-48">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <circle cx="80" cy="80" r={radius} fill="none" stroke="rgb(30 41 59)" strokeWidth="12" />
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference}`}
            className={theme.text}
            stroke="currentColor"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-display text-5xl font-bold ${theme.text}`}>{score}</span>
          <span className="mt-1 text-xs font-medium uppercase tracking-widest text-slate-500">of 100</span>
        </div>
      </div>
      <div className={`mt-4 flex items-center gap-2 rounded-full px-4 py-1.5 ring-1 ${theme.bg} ${theme.ring}`}>
        <span className={`h-2 w-2 rounded-full ${theme.dot}`} />
        <span className={`text-sm font-semibold ${theme.text}`}>{theme.label}</span>
      </div>
    </div>
  );
}

export function SignalList({ signals }: { signals: Signal[] }) {
  return (
    <ul className="space-y-3">
      {signals.map((signal) => {
        const Icon = STATUS_ICON[signal.status];
        return (
          <li
            key={signal.label}
            className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-slate-700"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Icon className={`h-5 w-5 shrink-0 ${STATUS_COLOR[signal.status]}`} />
                <span className="text-sm font-semibold text-white">{signal.label}</span>
              </div>
              <span className="text-sm font-medium tabular-nums text-slate-400">{signal.score}</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full ${STATUS_BAR[signal.status]} transition-all duration-700`}
                style={{ width: `${signal.score}%` }}
              />
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-400">{signal.note}</p>
          </li>
        );
      })}
    </ul>
  );
}
