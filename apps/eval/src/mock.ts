// Deterministic mock generation for the eval harness. With no live key, the mock
// composes a coherent page from the exemplar corpus: it detects the roles and
// aesthetic named in the prompt, picks the best-matching exemplar per role via
// `retrieve`, and orders them like a real page. So the scoreboard measures the
// *taste corpus* against the discipline lints — the most honest signal available
// until the live model runs (SPEC §12). Same prompt → identical document.
import type { Doc, Section, SectionRole } from '@makeanything/dsl';
import { retrieve } from '@makeanything/exemplars';

const PAGE_ORDER: readonly SectionRole[] = [
  'nav',
  'hero',
  'features',
  'gallery',
  'testimonials',
  'pricing',
  'content',
  'faq',
  'form',
  'custom',
  'cta',
  'footer',
];

const ROLE_KEYWORDS: Record<SectionRole, readonly string[]> = {
  nav: ['nav', 'navbar', 'navigation', 'header', 'top bar'],
  hero: ['hero', 'headline', 'banner', 'splash', 'above the fold'],
  features: ['feature', 'benefit', 'capabilit', 'value prop'],
  gallery: ['gallery', 'portfolio', 'showcase', 'projects', 'photos'],
  testimonials: ['testimonial', 'quote', 'review', 'social proof'],
  pricing: ['pricing', 'price', 'plan', 'tier'],
  faq: ['faq', 'question', 'q&a'],
  cta: ['cta', 'call to action', 'get started', 'closing'],
  footer: ['footer', 'colophon'],
  content: ['article', 'blog', 'documentation', 'docs', 'prose', 'long-form', 'essay'],
  form: ['form', 'sign up', 'signup', 'login', 'contact', 'subscribe', 'newsletter'],
  custom: ['stat', 'manifesto', 'metrics'],
};

const STYLE_KEYWORDS: Record<string, readonly string[]> = {
  'saas-clean': ['saas', 'clean', 'minimal', 'modern', 'product', 'startup', 'professional', 'simple'],
  editorial: ['editorial', 'magazine', 'elegant', 'serif', 'refined', 'publication', 'journal'],
  brutalist: ['brutalist', 'bold', 'raw', 'loud', 'industrial', 'stark', 'heavy'],
};

// A sensible full page when the prompt names no specific role.
const DEFAULT_PAGE: readonly SectionRole[] = ['nav', 'hero', 'features', 'testimonials', 'pricing', 'cta', 'footer'];

function detectStyle(text: string): string[] {
  const hits = Object.entries(STYLE_KEYWORDS)
    .filter(([, words]) => words.some((w) => text.includes(w)))
    .map(([tag]) => tag);
  return hits.length > 0 ? hits : ['saas-clean'];
}

function detectRoles(text: string): SectionRole[] {
  const found = (Object.entries(ROLE_KEYWORDS) as [SectionRole, readonly string[]][])
    .filter(([, words]) => words.some((w) => text.includes(w)))
    .map(([role]) => role);
  const roles = found.length > 0 ? found : DEFAULT_PAGE;
  return PAGE_ORDER.filter((r) => roles.includes(r));
}

// Shared prompt→hint detection, reused by the live provider so both paths retrieve
// exemplars the same way.
export function detect(prompt: string): { roles: SectionRole[]; style: string[] } {
  const text = prompt.toLowerCase();
  return { roles: detectRoles(text), style: detectStyle(text) };
}

// Compose the mock document for a prompt. Deterministic and total.
export function composeMockDoc(prompt: string): Doc {
  const text = prompt.toLowerCase();
  const style = detectStyle(text);
  const roles = detectRoles(text);

  const seen = new Set<string>();
  const parts: Section[] = [];
  for (const role of roles) {
    const pick = retrieve(role, style, 1)[0];
    if (pick !== undefined && !seen.has(pick.id)) {
      seen.add(pick.id);
      parts.push(pick.fragment);
    }
  }

  // Guard: retrieval should always match a role, but never emit an empty doc.
  if (parts.length === 0) {
    const fallback = retrieve('hero', style, 1)[0];
    if (fallback !== undefined) parts.push(fallback.fragment);
  }

  return { version: 1, title: prompt.slice(0, 80) || 'Untitled', sections: parts };
}
