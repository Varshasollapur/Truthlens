import type { Signal, SignalStatus, Verdict, VerificationRow } from './types';

const SENSATIONAL_WORDS = [
  'shocking', 'unbelievable', 'bombshell', 'explosive', 'miracle', 'cure',
  'banned', 'they dont want you to know', "they don't want you to know",
  'secret', 'exposed', 'destroys', 'slams', 'wake up', 'sheeple',
  'conspiracy', 'cover-up', 'coverup', 'hoax', 'fraud', 'scandal',
];

const HEDGING_WORDS = [
  'allegedly', 'reportedly', 'rumor', 'rumour', 'unconfirmed', 'sources say',
  'claims', 'supposedly', 'possibly', 'might have', 'could have', 'appears to',
];

const LOGICAL_MARKERS = [
  'according to', 'the study', 'data shows', 'researchers', 'published',
  'research', 'survey', 'statistics', 'percent', '%', 'evidence',
  'peer-reviewed', 'dataset', 'analysis',
];

const EMOTIONAL_MARKERS = [
  'outrageous', 'devastating', 'terrifying', 'horrifying', 'insane',
  'disgusting', 'heartbreaking', 'furious', 'panic', 'crisis',
];

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function countMatches(text: string, words: string[]): number {
  let count = 0;
  for (const w of words) {
    if (text.includes(w)) count += 1;
  }
  return count;
}

function statusFromScore(score: number): SignalStatus {
  if (score >= 70) return 'good';
  if (score >= 40) return 'warning';
  return 'critical';
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface AnalysisResult {
  verdict: Verdict;
  credibilityScore: number;
  summary: string;
  signals: Signal[];
}

function analyzeText(text: string): AnalysisResult {
  const lower = text.toLowerCase();
  const words = text.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.length > 0);
  const sentenceCount = Math.max(sentences.length, 1);

  const sensational = countMatches(lower, SENSATIONAL_WORDS);
  const hedging = countMatches(lower, HEDGING_WORDS);
  const evidence = countMatches(lower, LOGICAL_MARKERS);
  const emotional = countMatches(lower, EMOTIONAL_MARKERS);

  const exclamations = (text.match(/!/g) || []).length;
  const allCapsWords = (text.match(/\b[A-Z]{3,}\b/g) || []).filter(
    (w) => !['AND', 'THE', 'FOR', 'NOT', 'YOU', 'YOUR', 'WITH', 'FROM', 'THIS', 'THAT', 'WHO', 'WHAT', 'WHEN', 'WHY', 'HOW', 'ALL', 'NEW', 'NOW', 'OUT', 'USA', 'WHO', 'CDC', 'FDA', 'FBI', 'UN', 'EU', 'UK', 'US', 'AI'].includes(w)
  ).length;

  const httpsUrls = (text.match(/https?:\/\/[^\s]+/g) || []).length;
  const hasSourceUrl = httpsUrls > 0;
  const typos = (text.match(/\b(teh|recieve|seperate|occured|definately|adress|goverment|beleive)\b/gi) || []).length;

  const sensationalScore = clamp(100 - sensational * 22 - emotional * 12, 0, 100);
  const toneScore = clamp(
    100 - exclamations * 9 - allCapsWords * 12 - Math.max(0, (exclamations + allCapsWords) / sentenceCount - 0.5) * 30,
    0,
    100
  );
  const evidenceScore = clamp(28 + evidence * 17 + (hasSourceUrl ? 20 : 0), 0, 100);
  const languageQualityScore = clamp(100 - typos * 15, 0, 100);
  const specificityScore = clamp(
    20 +
    (text.match(/\b\d{4}\b/g) || []).length * 10 +
    (text.match(/\b\d+([.,]\d+)?\s?(%|percent|dollars| euros?|pounds|people|cases|deaths|years|months|days)\b/gi) || []).length * 12 +
    (text.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/) ? 12 : 0),
    0,
    100
  );
  const hedgeScore = clamp(100 - hedging * 14, 0, 100);

  const signals: Signal[] = [
    {
      label: 'Sensational language',
      status: statusFromScore(sensationalScore),
      score: sensationalScore,
      note:
        sensational === 0
          ? 'No clickbait or alarmist phrasing detected.'
          : `Found ${sensational} sensational or emotionally charged term${sensational > 1 ? 's' : ''} commonly used in misleading content.`,
    },
    {
      label: 'Tone and formatting',
      status: statusFromScore(toneScore),
      score: toneScore,
      note:
        exclamations + allCapsWords === 0
          ? 'Calm, neutral presentation with no shouting (excess caps or exclamation marks).'
          : `${exclamations} exclamation mark${exclamations === 1 ? '' : 's'} and ${allCapsWords} all-caps word${allCapsWords === 1 ? '' : 's'} — a pattern typical of low-credibility posts.`,
    },
    {
      label: 'Evidence and sourcing',
      status: statusFromScore(evidenceScore),
      score: evidenceScore,
      note:
        evidence === 0 && !hasSourceUrl
          ? 'No references to studies, data, or external sources found in the text.'
          : `References to data or sources detected${hasSourceUrl ? ', including link(s) to cited material' : ''}.`,
    },
    {
      label: 'Specificity',
      status: statusFromScore(specificityScore),
      score: specificityScore,
      note:
        specificityScore < 40
          ? 'The content stays vague — few dates, numbers, or concrete details that could be checked.'
          : 'Contains concrete details (dates, figures, or named entities) that can be independently checked.',
    },
    {
      label: 'Confidence framing',
      status: statusFromScore(hedgeScore),
      score: hedgeScore,
      note:
        hedging === 0
          ? 'Statements are made directly, without hiding behind unverified attributions.'
          : `Found ${hedging} hedging phrase${hedging > 1 ? 's' : ''} like "allegedly" or "sources say" — the author may not have verified the claim.`,
    },
    {
      label: 'Language quality',
      status: statusFromScore(languageQualityScore),
      score: languageQualityScore,
      note:
        typos === 0
          ? 'No common spelling errors detected.'
          : `${typos} common spelling error${typos > 1 ? 's' : ''} found — often a marker of low-quality sources.`,
    },
  ];

  const weighted =
    sensationalScore * 0.22 +
    toneScore * 0.14 +
    evidenceScore * 0.24 +
    specificityScore * 0.16 +
    hedgeScore * 0.12 +
    languageQualityScore * 0.12;
  const credibilityScore = Math.round(clamp(weighted, 0, 100));

  let verdict: Verdict;
  if (credibilityScore >= 75) verdict = 'verified';
  else if (credibilityScore >= 50) verdict = 'questionable';
  else verdict = 'misleading';

  const strongest = [...signals].sort((a, b) => b.score - a.score)[0];
  const weakest = [...signals].sort((a, b) => a.score - b.score)[0];

  const summary =
    `TruthLens analyzed ${wordCount} word${wordCount === 1 ? '' : 's'} of text across ${signals.length} credibility signals. ` +
    `The content scores ${credibilityScore}/100. ` +
    (verdict === 'verified'
      ? 'Writing style, sourcing, and specificity look consistent with credible reporting. This does not guarantee factual accuracy — cross-check any surprising claim.'
      : verdict === 'questionable'
      ? `The content shows mixed signals. Its strongest area is "${strongest.label.toLowerCase()}", but "${weakest.label.toLowerCase()}" raises concern. Treat the claims as unconfirmed until you find a second, independent source.`
      : `The content matches several patterns common in misleading material, most notably "${weakest.label.toLowerCase()}". Avoid sharing it and verify the claim against a reputable source first.`);

  return { verdict, credibilityScore, summary, signals };
}

function analyzeImage(url: string): AnalysisResult {
  const trimmed = url.trim();
  const validUrl = /^https?:\/\/.+/i.test(trimmed);
  const isDataURL = /^data:image\//i.test(trimmed);
  const isBase64 = /^[A-Za-z0-9+/=]{200,}$/.test(trimmed);
  const looksLikeImage =
    validUrl || isDataURL || isBase64 ||
    /\.(png|jpe?g|gif|webp|avif|svg)(\?.*)?$/i.test(trimmed);

  const lower = trimmed.toLowerCase();
  const suspiciousHost = /(freenews|truth4all|realpatriot|news|blog|free|battle|truth|awakening|patriot)/.test(lower);
  const https = lower.startsWith('https://');
  const longUrl = trimmed.length > 180;

  const integrityScore = clamp(
    (validUrl || isDataURL || isBase64 ? 55 : 20) + (https ? 20 : 0) + (longUrl ? -10 : 10),
    0,
    100
  );
  const sourceScore = clamp(50 + (https ? 25 : 0) + (suspiciousHost ? -30 : 10), 0, 100);
  const metadataScore = 55;

  const signals: Signal[] = [
    {
      label: 'Technical integrity',
      status: statusFromScore(integrityScore),
      score: integrityScore,
      note: looksLikeImage
        ? validUrl
          ? 'A valid image link was provided and its structure is consistent with a real hosted image.'
          : 'The provided content is encoded image data rather than a hosted link, which limits what can be inspected.'
        : 'The provided value does not look like a working image link — check the URL and try again.',
    },
    {
      label: 'Source reputation',
      status: statusFromScore(sourceScore),
      score: sourceScore,
      note: suspiciousHost
        ? 'The link comes from a domain whose name matches patterns often used by unverified news aggregators. Check who runs the site.'
        : https
        ? 'The image is served over a secure connection. Original hosting details should still be confirmed manually.'
        : 'The link is not served over a secure connection, which is unusual for established publishers.',
    },
    {
      label: 'Manipulation heuristics',
      status: 'neutral',
      score: metadataScore,
      note: 'Automated pixel-level tampering detection is not available in this build. Check lighting direction, repeated facial features, warped text, and reversed-image-search the image manually.',
    },
  ];

  const credibilityScore = Math.round(clamp(integrityScore * 0.4 + sourceScore * 0.4 + metadataScore * 0.2, 0, 100));
  const verdict: Verdict = credibilityScore >= 75 ? 'verified' : credibilityScore >= 50 ? 'questionable' : 'misleading';

  const summary = looksLikeImage
    ? `TruthLens performed ${signals.length} checks on this image link and scored it ${credibilityScore}/100. ${verdict === 'verified' ? 'No obvious red flags in the link itself, but link checks cannot detect subtle visual manipulation.' : verdict === 'questionable' ? 'Some aspects of the source look unverified. Compare the image against trusted coverage before sharing.' : 'The source shows several red flags. Be skeptical of what the image claims to show and look for the original.'} ${verdict !== 'verified' ? 'For a deeper check, run the image through a reverse image search.' : ''}`
    : 'The provided value could not be recognized as an image link. Paste a direct link (ending in .jpg, .png, .webp, etc.) or a data URL and analyze again.';

  return { verdict, credibilityScore, summary, signals };
}

export function analyzeContent(contentType: 'text' | 'image', content: string, sourceUrl: string | null): AnalysisResult {
  return contentType === 'text' ? analyzeText(content) : analyzeImage(content);
}

export function verdictTheme(verdict: Verdict): { label: string; text: string; ring: string; bg: string; dot: string } {
  switch (verdict) {
    case 'verified':
      return { label: 'Likely credible', text: 'text-emerald-400', ring: 'ring-emerald-400/40', bg: 'bg-emerald-400/10', dot: 'bg-emerald-400' };
    case 'questionable':
      return { label: 'Questionable', text: 'text-amber-400', ring: 'ring-amber-400/40', bg: 'bg-amber-400/10', dot: 'bg-amber-400' };
    case 'misleading':
      return { label: 'High risk', text: 'text-rose-400', ring: 'ring-rose-400/40', bg: 'bg-rose-400/10', dot: 'bg-rose-400' };
    default:
      return { label: 'Unverified', text: 'text-slate-400', ring: 'ring-slate-400/40', bg: 'bg-slate-400/10', dot: 'bg-slate-400' };
  }
}
