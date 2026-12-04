import { useRef, useState } from 'react';
import { FileText, Image as ImageIcon, Loader2, ScanEye, Search, Link2 } from 'lucide-react';
import { analyzeContent } from '@/lib/analyze';
import type { VerificationRow } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { ScoreGauge, SignalList } from './Report';

type Tab = 'text' | 'image';

const SAMPLES: { title: string; text: string }[] = [
  {
    title: 'Viral health claim',
    text: 'SHOCKING! Doctors HATE this one simple trick. A new miracle cure for the flu has been discovered and Big Pharma is trying to ban it! They don\'t want you to know that drinking lemon water with salt cures the flu in 24 hours. Wake up, people!',
  },
  {
    title: 'Measured news excerpt',
    text: 'According to a peer-reviewed study published in March 2024, researchers tracked 12,000 adults over five years and found that participants who slept 7 to 8 hours per night had a 21% lower rate of reported seasonal illness. The data shows a consistent correlation, though the authors caution that further research is needed across other age groups.',
  },
  {
    title: 'Rumor-style post',
    text: 'Sources say the mayor might have secretly resigned last week. Reportedly there was a meeting nobody knew about. Possibly a scandal involving the city budget, allegedly. Unconfirmed, but supposedly an announcement is coming.',
  },
];

export default function Analyzer({ onSaved }: { onSaved: (row: VerificationRow) => void }) {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('text');
  const [text, setText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerificationRow | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const content = tab === 'text' ? text.trim() : imageUrl.trim();

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (tab === 'text' && text.trim().length < 20) {
      setError('Please paste at least 20 characters of text to analyze.');
      return;
    }
    if (tab === 'image' && imageUrl.trim().length < 8) {
      setError('Please paste an image link to analyze.');
      return;
    }

    setAnalyzing(true);
    await new Promise((r) => setTimeout(r, 1400));

    try {
      const full = tab === 'text' ? text.trim() : imageUrl.trim();
      const analysis = analyzeContent(tab, full, sourceUrl.trim() || null);
      const preview =
        tab === 'image'
          ? 'Image analysis'
          : full.length > 120
          ? full.slice(0, 120).replace(/\s+\S*$/, '') + '…'
          : full;

      const row = {
        user_id: user!.id,
        content_type: tab,
        source_url: sourceUrl.trim() || null,
        content_preview: preview,
        content_full: full,
        verdict: analysis.verdict,
        credibility_score: analysis.credibilityScore,
        summary: analysis.summary,
        signals: analysis.signals,
      };

      const { data, error: insertError } = await supabase
        .from('verifications')
        .insert(row)
        .select()
        .single();

      if (insertError) throw insertError;
      const saved = data as VerificationRow;
      setResult(saved);
      onSaved(saved);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The analysis could not be saved. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-7">
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-slate-800/70 p-1 sm:max-w-xs">
          {([['text', FileText], ['image', ImageIcon]] as const).map(([t, Icon]) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t as Tab);
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition-colors ${
                tab === t ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t === 'text' ? 'Text / claims' : 'Image link'}
            </button>
          ))}
        </div>

        <form onSubmit={handleAnalyze} className="space-y-4">
          {tab === 'text' ? (
            <div>
              <label htmlFor="content" className="mb-1.5 block text-sm font-medium text-slate-300">
                Paste the claim, article or post
              </label>
              <textarea
                id="content"
                rows={7}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste the full text you want to verify — a news excerpt, social post, or claim someone sent you."
                className="w-full resize-y rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-3 text-sm leading-relaxed text-white placeholder-slate-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20"
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500">Try a sample:</span>
                {SAMPLES.map((s) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => {
                      setText(s.text);
                      setError(null);
                    }}
                    className="rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300"
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="imgurl" className="mb-1.5 block text-sm font-medium text-slate-300">
                Image link
              </label>
              <input
                id="imgurl"
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20"
              />
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Paste a direct link to an image (ending in .jpg, .png, .webp and so on). TruthLens checks the link and its source; for deepfakes, look for warped hands, mismatched lighting and garbled text.
              </p>
            </div>
          )}

          <div>
            <label htmlFor="srcurl" className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-300">
              <Link2 className="h-3.5 w-3.5 text-slate-500" />
              Source URL <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="srcurl"
              type="text"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="Where did you find this content?"
              className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">{error}</p>
          )}

          <button
            type="submit"
            disabled={analyzing || (tab === 'text' ? !text.trim() : !imageUrl.trim())}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing content…
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                Verify content
              </>
            )}
          </button>
        </form>
      </div>

      {analyzing && (
        <div className="flex flex-col items-center rounded-2xl border border-slate-800 bg-slate-900/40 py-14">
          <div className="relative">
            <ScanEye className="h-12 w-12 animate-pulse text-cyan-300" />
          </div>
          <p className="mt-4 text-sm font-medium text-slate-300">Running credibility signals…</p>
          <p className="mt-1 text-xs text-slate-500">Scoring language, sourcing, tone and specificity</p>
        </div>
      )}

      {result && !analyzing && (
        <div ref={resultRef} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-7">
          <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-start">
            <div className="shrink-0">
              <ScoreGauge score={result.credibility_score} verdict={result.verdict} />
            </div>
            <div className="flex-1">
              <h2 className="font-display text-lg font-semibold text-white">Analysis summary</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{result.summary}</p>
              {result.source_url && (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                  <Link2 className="h-3.5 w-3.5" />
                  Source provided: <span className="truncate text-slate-400">{result.source_url}</span>
                </p>
              )}
            </div>
          </div>

          <div className="mt-8">
            <h3 className="mb-4 flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-wider text-slate-400">
              <span className="h-px flex-1 bg-slate-800" />
              Credibility signals
              <span className="h-px flex-1 bg-slate-800" />
            </h3>
            <SignalList signals={result.signals} />
          </div>
        </div>
      )}
    </div>
  );
}
