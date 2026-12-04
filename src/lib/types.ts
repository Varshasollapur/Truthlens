export type Verdict = 'verified' | 'questionable' | 'misleading' | 'unverified';

export type ContentType = 'text' | 'image';

export type SignalStatus = 'good' | 'warning' | 'critical' | 'neutral';

export interface Signal {
  label: string;
  status: SignalStatus;
  score: number;
  note: string;
}

export interface VerificationRow {
  id: string;
  user_id: string;
  content_type: ContentType;
  source_url: string | null;
  content_preview: string;
  content_full: string;
  verdict: Verdict;
  credibility_score: number;
  summary: string;
  signals: Signal[];
  created_at: string;
}
