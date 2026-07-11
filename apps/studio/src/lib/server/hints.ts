// Dumb intent→hint extraction feeding `retrieve` (SPEC §9 step 3). Keyword scan
// only — no model, no embeddings. Pure over its input so it unit-tests trivially.
// The primary role is the earliest role keyword in the prompt; style hints are the
// aesthetics named, defaulting to saas-clean so even a bare prompt gets structure.
import type { Doc, SectionRole } from '@makeanything/dsl';
import { retrieve } from '@makeanything/exemplars';

// Role synonyms, scanned as whole-word-ish substrings. Order is irrelevant — the
// winner is chosen by earliest match position in the prompt, not list order.
const ROLE_KEYWORDS: Record<SectionRole, readonly string[]> = {
  nav: ['nav', 'navbar', 'navigation', 'header', 'top bar', 'menu bar'],
  hero: ['hero', 'headline', 'banner', 'splash', 'above the fold'],
  features: ['feature', 'benefit', 'capabilit', 'value prop', 'what it does'],
  gallery: ['gallery', 'portfolio', 'showcase', 'work grid', 'projects', 'photos'],
  testimonials: ['testimonial', 'quote', 'review', 'social proof'],
  pricing: ['pricing', 'price', 'plan', 'tier', 'subscription cost'],
  faq: ['faq', 'question', 'q&a', 'q and a'],
  cta: ['cta', 'call to action', 'get started', 'sign-up section', 'closing'],
  footer: ['footer', 'colophon', 'bottom bar'],
  content: ['article', 'blog', 'documentation', 'docs', 'prose', 'long-form', 'essay'],
  form: ['form', 'sign up', 'signup', 'login', 'contact', 'subscribe', 'newsletter', 'input field'],
  custom: ['stat', 'manifesto', 'metrics', 'numbers band'],
};

const STYLE_KEYWORDS: Record<string, readonly string[]> = {
  'saas-clean': ['saas', 'clean', 'minimal', 'modern', 'product', 'startup', 'professional', 'simple'],
  editorial: ['editorial', 'magazine', 'elegant', 'serif', 'refined', 'publication', 'journal', 'sophisticated'],
  brutalist: ['brutalist', 'bold', 'raw', 'loud', 'industrial', 'stark', 'heavy', 'aggressive'],
};

export interface Hints {
  readonly role: SectionRole | undefined;
  readonly styleHints: readonly string[];
}

export function extractHints(intent: string): Hints {
  const text = intent.toLowerCase();

  let role: SectionRole | undefined;
  let bestAt = Number.POSITIVE_INFINITY;
  for (const [candidate, words] of Object.entries(ROLE_KEYWORDS) as [SectionRole, readonly string[]][]) {
    for (const w of words) {
      const at = text.indexOf(w);
      if (at !== -1 && at < bestAt) {
        bestAt = at;
        role = candidate;
      }
    }
  }

  const styleHints = Object.entries(STYLE_KEYWORDS)
    .filter(([, words]) => words.some((w) => text.includes(w)))
    .map(([tag]) => tag);

  return { role, styleHints: styleHints.length > 0 ? styleHints : ['saas-clean'] };
}

// Retrieve exemplars for an intent and wrap each fragment as a standalone doc —
// the shape `runGeneration`/`assemble` expect (SPEC §9). Empty when nothing scores.
export function retrieveExemplars(intent: string, k = 3): Doc[] {
  const { role, styleHints } = extractHints(intent);
  return retrieve(role, styleHints, k).map((exemplar) => ({
    version: 1,
    title: exemplar.description,
    sections: [exemplar.fragment],
  }));
}
