import { useMemo, useState } from 'react';
import { FileText, History as HistoryIcon, Image as ImageIcon, Search, Trash2 } from 'lucide-react';
import type { Verdict, VerificationRow } from '@/lib/types';
import { verdictTheme } from '@/lib/analyze';
import { supabase } from '@/lib/supabase';
import { SignalList } from './Report';

interface Props {
  verifications: VerificationRow[];
  onDelete: (id: string) => void;
  onNewAnalysis: () => void;
}

function ScoreBadge({ score, verdict }: { score: number; verdict: Verdict }) {
  const theme = verdictTheme(verdict);
  return (
    <div className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl ring-1 ${theme.bg} ${theme.ring}`}>
      <span className={`font-display text-sm font-bold ${theme.text}`}>{score}</span>
      <span className="text-[9px] font-medium uppercase tracking-wide text-slate-500">score</span>
    </div>
  );
}

export default function HistoryPanel({ verifications, onDelete, onNewAnalysis }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Verdict | 'all'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return verifications.filter((v) => {
      if (filter !== 'all' && v.verdict !== filter) return false;
      if (!q) return true;
      return (
        v.content_preview.toLowerCase().includes(q) ||
        v.summary.toLowerCase().includes(q)
      );
    });
  }, [verifications, query, filter]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    const { error } = await supabase.from('verifications').delete().eq('id', id);
    if (!error) onDelete(id);
    setDeletingId(null);
  }

  const FILTERS: { key: Verdict | 'all'; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'verified', label: 'Credible' },
    { key: 'questionable', label: 'Questionable' },
    { key: 'misleading', label: 'High risk' },
  ];

  if (verifications.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-800 py-20 text-center">
        <HistoryIcon className="h-10 w-10 text-slate-600" />
        <h2 className="mt-4 font-display text-lg font-semibold text-white">No verifications yet</h2>
        <p className="mt-1 max-w-sm text-sm text-slate-400">
          When you verify a claim or image, it will be saved here so you can revisit it any time.
        </p>
        <button
          onClick={onNewAnalysis}
          className="mt-6 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
        >
          Run your first analysis
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your history…"
            className="w-full rounded-lg border border-slate-700 bg-slate-800/60 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                filter === key
                  ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30'
                  : 'bg-slate-800/70 text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <ul className="space-y-3">
        {filtered.map((v) => {
          const theme = verdictTheme(v.verdict);
          const expanded = expandedId === v.id;
          const date = new Date(v.created_at);
          return (
            <li key={v.id} className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 transition hover:border-slate-700">
              <button
                onClick={() => setExpandedId(expanded ? null : v.id)}
                className="flex w-full items-start gap-4 p-4 text-left"
              >
                {v.content_type === 'text' ? (
                  <FileText className="mt-3.5 h-5 w-5 shrink-0 text-slate-500" />
                ) : (
                  <ImageIcon className="mt-3.5 h-5 w-5 shrink-0 text-slate-500" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${theme.bg} ${theme.ring} ${theme.text}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
                      {theme.label}
                    </span>
                    <span className="text-xs text-slate-500">
                      {date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} ·{' '}
                      {date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-300">{v.content_preview}</p>
                </div>
                <ScoreBadge score={v.credibility_score} verdict={v.verdict} />
              </button>

              {expanded && (
                <div className="border-t border-slate-800 px-4 py-5 sm:px-6">
                  <p className="text-sm leading-relaxed text-slate-300">{v.summary}</p>
                  <h4 className="mb-3 mt-5 text-xs font-semibold uppercase tracking-wider text-slate-500">Credibility signals</h4>
                  <SignalList signals={v.signals} />
                  <div className="mt-5 flex justify-end">
                    <button
                      onClick={() => handleDelete(v.id)}
                      disabled={deletingId === v.id}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {deletingId === v.id ? 'Deleting…' : 'Delete from history'}
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {filtered.length === 0 && (
        <p className="py-10 text-center text-sm text-slate-500">No verifications match your search or filter.</p>
      )}
    </div>
  );
}
