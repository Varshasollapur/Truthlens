import { useState } from 'react';
import { Link2, Loader2, ScanEye, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type Mode = 'sign-in' | 'sign-up';

const FEATURES = [
  { icon: ScanEye, title: 'Signal analysis', desc: 'Six weighted credibility signals, from sensational phrasing to sourcing quality.' },
  { icon: ShieldCheck, title: 'Verdict you can act on', desc: 'A clear 0-100 credibility score with plain-language guidance on what to do next.' },
  { icon: TrendingUp, title: 'Track your history', desc: 'Every analysis is saved to your private history so you can revisit past checks.' },
];

export default function AuthScreen() {
  const [mode, setMode] = useState<Mode>('sign-up');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'sign-up') {
        const { error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() || email.split('@')[0] } },
        });
        if (err) throw err;
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 bg-grid">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col lg:flex-row">
        <div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-10 lg:pr-16">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10 ring-1 ring-cyan-400/30">
              <ScanEye className="h-6 w-6 text-cyan-300" />
            </div>
            <span className="font-display text-2xl font-bold tracking-tight text-white">TruthLens</span>
          </div>

          <h1 className="mt-10 font-display text-4xl font-bold leading-tight text-white sm:text-5xl">
            Verify before<br />you share.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-slate-400">
            TruthLens analyzes claims, articles and images for the patterns of misinformation — so you can decide with confidence what deserves your trust.
          </p>

          <div className="mt-10 space-y-5">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex gap-4">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800/80 ring-1 ring-slate-700">
                  <Icon className="h-4.5 w-4.5 h-5 w-5 text-cyan-300" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-400">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-10 flex items-center gap-2 text-xs text-slate-500">
            <Sparkles className="h-3.5 w-3.5" />
            Heuristic analysis engine · Results are advisory, not definitive fact-checks
          </p>
        </div>

        <div className="flex w-full flex-1 items-center px-6 pb-16 sm:px-10 lg:max-w-md lg:flex-none lg:py-16">
          <div className="w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl shadow-cyan-500/5 backdrop-blur sm:p-8">
            <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-slate-800/70 p-1">
              {(['sign-up', 'sign-in'] as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMode(m);
                    setError(null);
                  }}
                  className={`rounded-md py-2 text-sm font-medium transition-colors ${
                    mode === m ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m === 'sign-up' ? 'Create account' : 'Sign in'}
                </button>
              ))}
            </div>

            <h2 className="font-display text-xl font-semibold text-white">
              {mode === 'sign-up' ? 'Get started free' : 'Welcome back'}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {mode === 'sign-up' ? 'Create an account to start verifying content.' : 'Sign in to access your verification history.'}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'sign-up' && (
                <div>
                  <label htmlFor="displayName" className="mb-1.5 block text-sm font-medium text-slate-300">
                    Display name
                  </label>
                  <input
                    id="displayName"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Alex Rivera"
                    autoComplete="name"
                    className="w-full rounded-lg border border-slate-700 bg-slate-800/60 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20"
                  />
                </div>
              )}
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-300">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full rounded-lg border border-slate-700 bg-slate-800/60 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20"
                />
              </div>
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-300">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800/60 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'sign-up' ? 'Create account' : 'Sign in'}
              </button>
            </form>

            <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <Link2 className="h-3 w-3" />
              Your analyses are private to your account.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
