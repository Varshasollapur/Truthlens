import { useCallback, useEffect, useState } from 'react';
import { History, Loader2, LogOut, ScanEye, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import type { VerificationRow } from '@/lib/types';
import Analyzer from '@/components/Analyzer';
import HistoryPanel from '@/components/HistoryPanel';

type View = 'analyze' | 'history';

export default function AppShell() {
  const { user, profile, signOut } = useAuth();
  const [view, setView] = useState<View>('analyze');
  const [verifications, setVerifications] = useState<VerificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('verifications')
      .select()
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) {
      setLoadError(error.message);
    } else {
      setLoadError(null);
      setVerifications((data as VerificationRow[]) ?? []);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    refresh().finally(() => setLoading(false));
  }, [user, refresh]);

  const onSaved = useCallback((row: VerificationRow) => {
    setVerifications((prev) => [row, ...prev]);
  }, []);

  const onDelete = useCallback((id: string) => {
    setVerifications((prev) => prev.filter((v) => v.id !== id));
  }, []);

  const highRisk = verifications.filter((v) => v.verdict === 'misleading').length;

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-400/10 ring-1 ring-cyan-400/30">
              <ScanEye className="h-5 w-5 text-cyan-300" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-white">TruthLens</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-1.5 rounded-full bg-slate-800/70 px-3 py-1.5 text-xs text-slate-400 ring-1 ring-slate-700 sm:flex">
              <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
              {verifications.length} verification{verifications.length === 1 ? '' : 's'}
              {highRisk > 0 && <span className="text-rose-400">· {highRisk} high risk</span>}
            </div>
            <span className="hidden max-w-[160px] truncate text-sm text-slate-400 md:block">
              {profile?.display_name || user?.email}
            </span>
            <button
              onClick={() => void signOut()}
              title="Sign out"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 text-slate-400 transition hover:border-slate-600 hover:text-slate-200"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              {view === 'analyze' ? 'Verify content' : 'Your verification history'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              {view === 'analyze'
                ? 'Paste a claim, article, post or image link and get a credibility breakdown.'
                : 'Every analysis you have run, saved privately to your account.'}
            </p>
          </div>
          <div className="flex gap-1 rounded-lg bg-slate-800/70 p-1">
            {([['analyze', 'New analysis'], ['history', 'History']] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setView(key as View)}
                className={`flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                  view === key ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {key === 'analyze' ? <ScanEye className="h-4 w-4" /> : <History className="h-4 w-4" />}
                {label}
              </button>
            ))}
          </div>
        </div>

        {loadError && (
          <p className="mb-6 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
            Your history could not be loaded: {loadError}
          </p>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-7 w-7 animate-spin text-cyan-300" />
          </div>
        ) : view === 'analyze' ? (
          <Analyzer onSaved={onSaved} />
        ) : (
          <HistoryPanel verifications={verifications} onDelete={onDelete} onNewAnalysis={() => setView('analyze')} />
        )}
      </main>

      <footer className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <p className="border-t border-slate-800/80 pt-6 text-center text-xs text-slate-600">
          TruthLens provides heuristic credibility analysis for informational purposes. It is not a substitute for professional fact-checking.
        </p>
      </footer>
    </div>
  );
}
