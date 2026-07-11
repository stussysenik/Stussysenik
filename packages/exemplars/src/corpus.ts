// The taste corpus (SPEC §7): 28 hand-transcribed section fragments spanning all
// twelve roles across three aesthetics. Structure only is transcribed from studied
// references (grid rhythm, asymmetry, spacing ratios); every word is original dummy
// copy, chosen so the fragment reads *well* in B&W, not merely valid. Mobile-first:
// horizontal splits either use fill/portion distribution or hide the secondary
// column on mobile, so nothing overflows the 390px viewport.
import { btn, col, ex, field, fill, grid, media, portion, px, row, text } from './build.ts';
import type { Exemplar } from './types.ts';

const SAAS = ['saas-clean'];
const EDITORIAL = ['editorial'];
const BRUTALIST = ['brutalist'];

export const CORPUS: readonly Exemplar[] = [
  // ─── nav ─────────────────────────────────────────────────────────────────
  ex(
    'nav-saas',
    'nav',
    SAAS,
    'Clean product nav: wordmark left, centered links, sign-up button right.',
    { padding: { x: 24, y: 16 } },
    row(
      'nav-saas-bar',
      { width: fill, alignY: 'centerY', spacing: 24 },
      text('nav-saas-logo', 'h3', 'Northwind'),
      row(
        'nav-saas-links',
        { width: fill, alignX: 'centerX', spacing: 24, visible: { base: false, tablet: true } },
        text('nav-saas-l1', 'body', 'Product'),
        text('nav-saas-l2', 'body', 'Solutions'),
        text('nav-saas-l3', 'body', 'Pricing'),
        text('nav-saas-l4', 'body', 'Docs'),
      ),
      btn('nav-saas-cta', 'Start free', { width: px(120) }),
    ),
  ),
  ex(
    'nav-editorial',
    'nav',
    EDITORIAL,
    'Editorial masthead: serif wordmark, thin right-aligned index, menu on mobile.',
    { padding: { x: 32, y: 16 } },
    row(
      'nav-ed-bar',
      { width: fill, alignY: 'centerY', spacing: 16 },
      text('nav-ed-mark', 'h2', 'Atelier'),
      row(
        'nav-ed-links',
        { width: fill, alignX: 'right', spacing: 32, visible: { base: false, tablet: true } },
        text('nav-ed-l1', 'small', 'Work'),
        text('nav-ed-l2', 'small', 'Studio'),
        text('nav-ed-l3', 'small', 'Journal'),
        text('nav-ed-l4', 'small', 'Contact'),
      ),
      text('nav-ed-menu', 'small', 'Menu', { visible: { base: true, tablet: false } }),
    ),
  ),

  // ─── hero ────────────────────────────────────────────────────────────────
  ex(
    'hero-saas',
    'hero',
    SAAS,
    'Centered SaaS hero: eyebrow, display headline, constrained subhead, two CTAs.',
    { padding: { x: 24, y: 96 } },
    col(
      'hero-saas-col',
      { width: fill, alignX: 'centerX', spacing: 24 },
      text('hero-saas-eyebrow', 'small', 'Now in open beta', { alignX: 'centerX' }),
      text('hero-saas-head', 'display', 'Ship the interface, not the meeting', { alignX: 'centerX' }),
      text('hero-saas-sub', 'body', 'Describe what you want in plain language and get a clean, responsive layout you can edit — no design tool, no handoff.', {
        width: { base: fill, desktop: px(640) },
        alignX: 'centerX',
      }),
      row(
        'hero-saas-actions',
        { alignX: 'centerX', spacing: 12 },
        btn('hero-saas-go', 'Start building', { width: { base: fill, tablet: px(180) } }),
        btn('hero-saas-demo', 'Watch the tour', { width: { base: fill, tablet: px(180) } }),
      ),
    ),
  ),
  ex(
    'hero-editorial',
    'hero',
    EDITORIAL,
    'Asymmetric 7/5 editorial hero: text column beside a tall portrait, stacks on mobile.',
    { padding: { x: 32, y: 96 } },
    row(
      'hero-ed-split',
      { width: fill, spacing: 48, alignY: 'centerY' },
      col(
        'hero-ed-text',
        { width: { base: fill, tablet: portion(7) }, spacing: 24 },
        text('hero-ed-kicker', 'small', 'Issue No. 04'),
        text('hero-ed-head', 'display', 'A quiet argument for slower software'),
        text('hero-ed-body', 'body', 'We spent a season rebuilding the parts nobody photographs — the empty states, the error copy, the seams between screens.'),
        btn('hero-ed-read', 'Read the essay', { width: px(200) }),
      ),
      col(
        'hero-ed-media',
        { width: portion(5), visible: { base: false, tablet: true } },
        media('hero-ed-img', 'image', '3:4', { width: fill }),
      ),
    ),
  ),
  ex(
    'hero-brutalist',
    'hero',
    BRUTALIST,
    'Brutalist hero: oversized left-set headline, tight spacing, single blunt CTA.',
    { padding: { x: 24, y: 64 } },
    col(
      'hero-bru-col',
      { width: fill, spacing: 8 },
      text('hero-bru-l1', 'display', 'MAKE'),
      text('hero-bru-l2', 'display', 'ANYTHING'),
      text('hero-bru-l3', 'display', 'FAST.'),
      text('hero-bru-sub', 'h3', 'A layout engine with no opinions about your taste — only your grid.', { padding: { x: 0, y: 16 } }),
      btn('hero-bru-go', 'ENTER', { width: px(200) }),
    ),
  ),

  // ─── features ──────────────────────────────────────────────────────────────
  ex(
    'features-saas',
    'features',
    SAAS,
    'Three-up feature grid with icon, title, and supporting line per card.',
    { padding: { x: 24, y: 96 } },
    col(
      'feat-saas-col',
      { width: fill, spacing: 48 },
      col(
        'feat-saas-head',
        { width: fill, alignX: 'centerX', spacing: 12 },
        text('feat-saas-eyebrow', 'small', 'Why teams switch', { alignX: 'centerX' }),
        text('feat-saas-title', 'h2', 'Everything you need to go from prompt to page', { alignX: 'centerX' }),
      ),
      grid(
        'feat-saas-grid',
        { width: fill, columns: { base: 1, tablet: 2, desktop: 3 }, gap: 32 },
        card('feat-saas-c1', 'Instant structure', 'Type a sentence and watch a real, responsive skeleton assemble on the canvas.'),
        card('feat-saas-c2', 'Edit by intent', 'Ask for one change; every untouched section stays byte-for-byte as it was.'),
        card('feat-saas-c3', 'Branch freely', 'Rewind to any past state and fork a new direction without losing the old one.'),
        card('feat-saas-c4', 'Solve, not guess', 'A deterministic layout engine resolves every constraint before a pixel renders.'),
        card('feat-saas-c5', 'Black-and-white first', 'Prove the hierarchy in monochrome, then add color once the bones are right.'),
        card('feat-saas-c6', 'Export clean', 'Ship a single self-contained HTML file — no runtime, no dependency, no build.'),
      ),
    ),
  ),
  ex(
    'features-editorial',
    'features',
    EDITORIAL,
    'Numbered editorial feature list: large index numeral beside title and prose.',
    { padding: { x: 32, y: 96 } },
    col(
      'feat-ed-col',
      { width: fill, spacing: 48 },
      text('feat-ed-title', 'h2', 'Four principles we kept'),
      grid(
        'feat-ed-grid',
        { width: fill, columns: { base: 1, desktop: 2 }, gap: 48 },
        numbered('feat-ed-i1', '01', 'Restraint', 'Every element must earn its place or leave the page. Whitespace is a decision, not a leftover.'),
        numbered('feat-ed-i2', '02', 'Rhythm', 'Spacing follows one scale, so the eye can trust the distance between two things.'),
        numbered('feat-ed-i3', '03', 'Contrast', 'One clear voice per screen. If everything shouts, nothing is heard.'),
        numbered('feat-ed-i4', '04', 'Honesty', 'Real copy, real states. A layout that lies in the mockup lies in production.'),
      ),
    ),
  ),
  ex(
    'features-brutalist',
    'features',
    BRUTALIST,
    'Brutalist three-cell capability band, zero gap, heavy titles, flat blocks.',
    { padding: { x: 24, y: 48 } },
    col(
      'feat-bru-col',
      { width: fill, spacing: 24 },
      text('feat-bru-title', 'h1', 'WHAT IT DOES'),
      grid(
        'feat-bru-grid',
        { width: fill, columns: { base: 1, desktop: 3 }, gap: 0 },
        cell('feat-bru-c1', 'RESOLVE', 'Constraints in, geometry out. Same input, same output, forever.'),
        cell('feat-bru-c2', 'RENDER', 'Fluid CSS with two breakpoints. No framework tax.'),
        cell('feat-bru-c3', 'REWIND', 'An append-only history you can walk backward through.'),
      ),
    ),
  ),

  // ─── gallery ─────────────────────────────────────────────────────────────
  ex(
    'gallery-editorial',
    'gallery',
    EDITORIAL,
    'Editorial project grid: three-up captioned plates with generous gutters.',
    { padding: { x: 32, y: 64 } },
    col(
      'gal-ed-col',
      { width: fill, spacing: 32 },
      text('gal-ed-title', 'h2', 'Selected work, 2021–2024'),
      grid(
        'gal-ed-grid',
        { width: fill, columns: { base: 1, tablet: 2, desktop: 3 }, gap: 24 },
        plate('gal-ed-p1', '4:3', 'Meridian', 'Brand system'),
        plate('gal-ed-p2', '4:3', 'Coastline', 'Editorial site'),
        plate('gal-ed-p3', '4:3', 'Fathom', 'Data product'),
        plate('gal-ed-p4', '4:3', 'Almanac', 'Print + web'),
        plate('gal-ed-p5', '4:3', 'Ferro', 'Type specimen'),
        plate('gal-ed-p6', '4:3', 'Solace', 'Mobile app'),
      ),
    ),
  ),
  ex(
    'gallery-brutalist',
    'gallery',
    BRUTALIST,
    'Dense brutalist tile wall: square plates, no gap, edge-to-edge.',
    { padding: 0 },
    grid(
      'gal-bru-grid',
      { width: fill, columns: { base: 2, desktop: 4 }, gap: 0 },
      media('gal-bru-1', 'image', '1:1', { width: fill }),
      media('gal-bru-2', 'image', '1:1', { width: fill }),
      media('gal-bru-3', 'image', '1:1', { width: fill }),
      media('gal-bru-4', 'image', '1:1', { width: fill }),
      media('gal-bru-5', 'image', '1:1', { width: fill }),
      media('gal-bru-6', 'image', '1:1', { width: fill }),
      media('gal-bru-7', 'image', '1:1', { width: fill }),
      media('gal-bru-8', 'image', '1:1', { width: fill }),
    ),
  ),

  // ─── testimonials ──────────────────────────────────────────────────────────
  ex(
    'testimonials-saas',
    'testimonials',
    SAAS,
    'Three-up quote cards, each with an avatar, name, and role footer.',
    { padding: { x: 24, y: 96 } },
    col(
      'test-saas-col',
      { width: fill, spacing: 48 },
      text('test-saas-title', 'h2', 'Teams that stopped waiting on mockups', { alignX: 'centerX' }),
      grid(
        'test-saas-grid',
        { width: fill, columns: { base: 1, desktop: 3 }, gap: 24 },
        quote('test-saas-q1', 'We shipped the pricing page in an afternoon. The layout just held at every width.', 'Dana Okafor', 'Head of Product, Reel'),
        quote('test-saas-q2', 'It reads like a wireframe that already made its mind up. That is exactly what we needed.', 'Sam Ijeoma', 'Design Lead, Kettle'),
        quote('test-saas-q3', 'The edit-by-intent flow is the first one that never quietly broke the rest of my page.', 'Priya Menon', 'Founder, Almanac'),
      ),
    ),
  ),
  ex(
    'testimonials-editorial',
    'testimonials',
    EDITORIAL,
    'Single centered pull-quote with an understated attribution line.',
    { padding: { x: 32, y: 96 } },
    col(
      'test-ed-col',
      { width: { base: fill, desktop: px(760) }, alignX: 'centerX', spacing: 32 },
      text('test-ed-quote', 'h1', '“It made our whole team argue about spacing again — in the best possible way.”', { alignX: 'centerX' }),
      row(
        'test-ed-attr',
        { alignX: 'centerX', spacing: 12, alignY: 'centerY' },
        media('test-ed-av', 'avatar', '1:1', { width: px(48) }),
        col(
          'test-ed-who',
          { spacing: 0 },
          text('test-ed-name', 'small', 'Lena Marsh'),
          text('test-ed-role', 'caption', 'Editor-in-Chief, Fold'),
        ),
      ),
    ),
  ),

  // ─── pricing ───────────────────────────────────────────────────────────────
  ex(
    'pricing-saas',
    'pricing',
    SAAS,
    'Three-tier pricing grid: name, price, description, feature list, and CTA.',
    { padding: { x: 24, y: 96 } },
    col(
      'price-saas-col',
      { width: fill, spacing: 48 },
      text('price-saas-title', 'h2', 'Simple pricing that scales with you', { alignX: 'centerX' }),
      grid(
        'price-saas-grid',
        { width: fill, columns: { base: 1, desktop: 3 }, gap: 24 },
        tier('price-saas-t1', 'Starter', '$0', 'For side projects and first drafts.', ['1 project', 'Mock generation', 'HTML export'], 'Start free'),
        tier('price-saas-t2', 'Studio', '$29', 'For teams shipping real pages weekly.', ['Unlimited projects', 'Live generation', 'Version history', 'Priority export'], 'Choose Studio'),
        tier('price-saas-t3', 'Scale', '$99', 'For orgs with a design system to feed.', ['Everything in Studio', 'Shared exemplars', 'Eval dashboards', 'SSO'], 'Contact sales'),
      ),
    ),
  ),
  ex(
    'pricing-brutalist',
    'pricing',
    BRUTALIST,
    'Brutalist price slab: two blunt plans, huge numerals, zero decoration.',
    { padding: { x: 24, y: 48 } },
    col(
      'price-bru-col',
      { width: fill, spacing: 24 },
      text('price-bru-title', 'h1', 'PICK ONE'),
      grid(
        'price-bru-grid',
        { width: fill, columns: { base: 1, desktop: 2 }, gap: 0 },
        slab('price-bru-t1', 'SOLO', '$12', 'Everything, one seat.', 'GET SOLO'),
        slab('price-bru-t2', 'CREW', '$40', 'Everything, five seats.', 'GET CREW'),
      ),
    ),
  ),
  ex(
    'pricing-editorial',
    'pricing',
    EDITORIAL,
    'Editorial pricing table: two plans as prose rows with an inline rate.',
    { padding: { x: 32, y: 96 } },
    col(
      'price-ed-col',
      { width: { base: fill, desktop: px(760) }, alignX: 'centerX', spacing: 32 },
      text('price-ed-title', 'h2', 'Two ways to subscribe'),
      col(
        'price-ed-rows',
        { width: fill, spacing: 32 },
        planRow('price-ed-r1', 'Reader', 'The full archive and every new issue, delivered monthly.', '$6 / mo'),
        planRow('price-ed-r2', 'Patron', 'Everything in Reader, plus the annual print edition and studio notes.', '$18 / mo'),
      ),
    ),
  ),

  // ─── faq ─────────────────────────────────────────────────────────────────
  ex(
    'faq-saas',
    'faq',
    SAAS,
    'Stacked FAQ list: question as subhead, answer as body, single column.',
    { padding: { x: 24, y: 96 } },
    col(
      'faq-saas-col',
      { width: { base: fill, desktop: px(720) }, alignX: 'centerX', spacing: 32 },
      text('faq-saas-title', 'h2', 'Questions, answered'),
      qa('faq-saas-1', 'Do I need a design background?', 'No. You describe the page in plain words; the engine handles structure, spacing, and responsiveness.'),
      qa('faq-saas-2', 'Can I edit what it generates?', 'Yes — ask for a change and only the sections you named are touched. The rest stays exactly as it was.'),
      qa('faq-saas-3', 'What does export give me?', 'A single self-contained HTML file with inlined CSS and two breakpoints. No JavaScript, no runtime.'),
      qa('faq-saas-4', 'Is my history saved?', 'Every generation and edit is an append-only node you can rewind to or branch from at any time.'),
    ),
  ),
  ex(
    'faq-editorial',
    'faq',
    EDITORIAL,
    'Two-column editorial FAQ: paired question-and-answer blocks with wide gutters.',
    { padding: { x: 32, y: 96 } },
    col(
      'faq-ed-col',
      { width: fill, spacing: 48 },
      text('faq-ed-title', 'h2', 'Before you ask'),
      grid(
        'faq-ed-grid',
        { width: fill, columns: { base: 1, desktop: 2 }, gap: 48 },
        qa('faq-ed-1', 'Who is this for?', 'Editors, founders, and engineers who would rather argue about the argument than the alignment.'),
        qa('faq-ed-2', 'Does it replace a designer?', 'No. It removes the blank page so a designer starts from a structured draft instead of nothing.'),
        qa('faq-ed-3', 'Why black and white?', 'Color hides weak hierarchy. If a page works in monochrome, it works.'),
        qa('faq-ed-4', 'Can I bring my system?', 'Shared exemplars let a team feed its own grid rhythms and spacing ratios into every generation.'),
      ),
    ),
  ),

  // ─── cta ─────────────────────────────────────────────────────────────────
  ex(
    'cta-saas',
    'cta',
    SAAS,
    'Centered closing CTA: headline, one supporting line, primary and ghost buttons.',
    { padding: { x: 24, y: 96 } },
    col(
      'cta-saas-col',
      { width: fill, alignX: 'centerX', spacing: 24 },
      text('cta-saas-head', 'h1', 'Start with a sentence', { alignX: 'centerX' }),
      text('cta-saas-sub', 'body', 'Your first page is one prompt away. No card, no setup, no blank canvas.', {
        width: { base: fill, desktop: px(560) },
        alignX: 'centerX',
      }),
      row(
        'cta-saas-actions',
        { alignX: 'centerX', spacing: 12 },
        btn('cta-saas-go', 'Open the studio', { width: { base: fill, tablet: px(200) } }),
        btn('cta-saas-docs', 'Read the docs', { width: { base: fill, tablet: px(160) } }),
      ),
    ),
  ),
  ex(
    'cta-brutalist',
    'cta',
    BRUTALIST,
    'Brutalist full-bleed CTA: single oversized line and one full-width button.',
    { padding: { x: 24, y: 64 } },
    col(
      'cta-bru-col',
      { width: fill, spacing: 24 },
      text('cta-bru-head', 'display', 'STOP MOCKING. START MAKING.'),
      btn('cta-bru-go', 'MAKE ANYTHING', { width: fill }),
    ),
  ),
  ex(
    'cta-editorial',
    'cta',
    EDITORIAL,
    'Editorial sign-off: a short invitation with a single restrained link-button.',
    { padding: { x: 32, y: 96 } },
    col(
      'cta-ed-col',
      { width: { base: fill, desktop: px(640) }, alignX: 'centerX', spacing: 16 },
      text('cta-ed-head', 'h1', 'The next issue is already taking shape.', { alignX: 'centerX' }),
      text('cta-ed-sub', 'body', 'Leave your name and we will send it the morning it ships — nothing else.', { alignX: 'centerX' }),
      btn('cta-ed-join', 'Join the list', { width: px(200) }),
    ),
  ),

  // ─── footer ──────────────────────────────────────────────────────────────
  ex(
    'footer-saas',
    'footer',
    SAAS,
    'Four-column SaaS footer with link groups above a thin copyright row.',
    { padding: { x: 24, y: 48 } },
    col(
      'foot-saas-col',
      { width: fill, spacing: 48 },
      grid(
        'foot-saas-grid',
        { width: fill, columns: { base: 2, tablet: 4 }, gap: 32 },
        linkGroup('foot-saas-g1', 'Product', ['Studio', 'Templates', 'Export', 'Changelog']),
        linkGroup('foot-saas-g2', 'Company', ['About', 'Careers', 'Press', 'Contact']),
        linkGroup('foot-saas-g3', 'Resources', ['Docs', 'Guides', 'Eval', 'Status']),
        linkGroup('foot-saas-g4', 'Legal', ['Privacy', 'Terms', 'Security', 'Cookies']),
      ),
      row(
        'foot-saas-base',
        { width: fill, alignY: 'centerY', spacing: 16 },
        text('foot-saas-copy', 'caption', '© 2024 Northwind Labs'),
        text('foot-saas-made', 'caption', 'Made with make-anything', { width: fill, alignX: 'right' }),
      ),
    ),
  ),
  ex(
    'footer-editorial',
    'footer',
    EDITORIAL,
    'Editorial colophon: large wordmark over a three-column index and fine print.',
    { padding: { x: 32, y: 64 } },
    col(
      'foot-ed-col',
      { width: fill, spacing: 48 },
      text('foot-ed-mark', 'display', 'Atelier'),
      grid(
        'foot-ed-grid',
        { width: fill, columns: { base: 1, tablet: 3 }, gap: 32 },
        linkGroup('foot-ed-g1', 'Sections', ['Work', 'Studio', 'Journal']),
        linkGroup('foot-ed-g2', 'Elsewhere', ['Instagram', 'Are.na', 'Newsletter']),
        linkGroup('foot-ed-g3', 'Studio', ['12 Marsh Lane', 'London E2', 'hello@atelier.co']),
      ),
      text('foot-ed-copy', 'caption', 'Set in the open. © Atelier, all issues.'),
    ),
  ),

  // ─── content ───────────────────────────────────────────────────────────────
  ex(
    'content-editorial',
    'content',
    EDITORIAL,
    'Long-form article column: title, byline, and body prose at a comfortable measure.',
    { padding: { x: 32, y: 64 } },
    col(
      'cont-ed-col',
      { width: { base: fill, desktop: px(680) }, alignX: 'centerX', spacing: 24 },
      text('cont-ed-title', 'h1', 'The empty state is the product'),
      text('cont-ed-byline', 'small', 'By R. Halloran · 6 min read'),
      text('cont-ed-p1', 'body', 'Most of a tool is the moment before you use it. The blinking cursor, the blank board, the form with nothing in it yet. We treat those moments as scenery, but they are the first thing anyone meets.'),
      text('cont-ed-sub', 'h2', 'Design the beginning'),
      text('cont-ed-p2', 'body', 'A good empty state does three things at once: it explains, it invites, and it shows the shape of what comes next. Do all three and the first click feels obvious.'),
      text('cont-ed-p3', 'body', 'Do none of them and the user does the design work in their head — badly, and resentfully. The blank page is not neutral. It is a question you forgot to answer.'),
    ),
  ),
  ex(
    'content-saas',
    'content',
    SAAS,
    'Documentation split: a section intro over a two-up pair of explainer blocks.',
    { padding: { x: 24, y: 64 } },
    col(
      'cont-saas-col',
      { width: fill, spacing: 32 },
      text('cont-saas-title', 'h2', 'How generation works'),
      text('cont-saas-lede', 'body', 'Every prompt runs the same pipeline whether the provider is the live model or the deterministic mock.', {
        width: { base: fill, desktop: px(640) },
      }),
      grid(
        'cont-saas-grid',
        { width: fill, columns: { base: 1, desktop: 2 }, gap: 24 },
        block('cont-saas-b1', 'Assemble', 'Doctrine, a terse vocabulary, and the retrieved exemplars are stacked into one ordered prompt before your intent.'),
        block('cont-saas-b2', 'Validate', 'The streamed document is parsed against the schema; an invalid draft is repaired once, then surfaced honestly if it still fails.'),
      ),
    ),
  ),

  // ─── form ────────────────────────────────────────────────────────────────
  ex(
    'form-saas',
    'form',
    SAAS,
    'Centered sign-up card: stacked fields, a consent row, and a full-width submit.',
    { padding: { x: 24, y: 64 } },
    col(
      'form-saas-col',
      { width: { base: fill, desktop: px(480) }, alignX: 'centerX', spacing: 24 },
      text('form-saas-title', 'h2', 'Create your account'),
      text('form-saas-sub', 'body', 'Start free. Upgrade the moment your first page ships.'),
      col(
        'form-saas-fields',
        { width: fill, spacing: 16 },
        field('form-saas-name', 'input', 'Full name'),
        field('form-saas-email', 'input', 'Work email'),
        field('form-saas-plan', 'select', 'Choose a plan'),
        row(
          'form-saas-consent',
          { width: fill, spacing: 8, alignY: 'centerY' },
          field('form-saas-agree', 'checkbox', 'I agree to the terms', { width: fill }),
        ),
        btn('form-saas-submit', 'Create account', { width: fill }),
      ),
    ),
  ),
  ex(
    'form-brutalist',
    'form',
    BRUTALIST,
    'Brutalist inline capture: shouted label over an email field and a blunt button.',
    { padding: { x: 24, y: 48 } },
    col(
      'form-bru-col',
      { width: fill, spacing: 16 },
      text('form-bru-title', 'h1', 'GET THE DROP'),
      text('form-bru-sub', 'body', 'One email when it ships. No newsletter, no funnel.'),
      row(
        'form-bru-row',
        { width: fill, spacing: 8, alignY: 'centerY' },
        field('form-bru-email', 'input', 'you@domain.com'),
        btn('form-bru-go', 'SEND IT', { width: px(140) }),
      ),
    ),
  ),

  // ─── custom ────────────────────────────────────────────────────────────────
  ex(
    'custom-editorial',
    'custom',
    EDITORIAL,
    'Editorial stat band: three large figures with quiet labels beneath.',
    { padding: { x: 32, y: 64 } },
    grid(
      'cust-ed-grid',
      { width: fill, columns: { base: 1, tablet: 3 }, gap: 32 },
      stat('cust-ed-s1', '12 yrs', 'building interfaces for print and screen'),
      stat('cust-ed-s2', '240+', 'issues, essays, and specimens shipped'),
      stat('cust-ed-s3', '1 rule', 'nothing on the page that has not earned it'),
    ),
  ),
  ex(
    'custom-brutalist',
    'custom',
    BRUTALIST,
    'Brutalist manifesto band: a caption label, one giant statement, and a tag wall.',
    { padding: { x: 24, y: 64 } },
    col(
      'cust-bru-col',
      { width: fill, spacing: 24 },
      text('cust-bru-label', 'caption', 'MANIFESTO / 001'),
      text('cust-bru-statement', 'display', 'THE GRID IS THE ONLY HONEST SURFACE.'),
      grid(
        'cust-bru-tags',
        { width: fill, columns: { base: 2, desktop: 4 }, gap: 0 },
        text('cust-bru-t1', 'small', 'NO SHADOWS'),
        text('cust-bru-t2', 'small', 'NO GRADIENTS'),
        text('cust-bru-t3', 'small', 'NO EXCUSES'),
        text('cust-bru-t4', 'small', 'NO FILLER'),
      ),
    ),
  ),
];

// ─── Local fragment builders (shared card shapes) ────────────────────────────

function card(id: string, title: string, body: string): Record<string, unknown> {
  return col(
    id,
    { width: fill, spacing: 12 },
    media(`${id}-ic`, 'icon', '1:1', { width: px(40) }),
    text(`${id}-t`, 'h3', title),
    text(`${id}-b`, 'body', body),
  );
}

function numbered(id: string, num: string, title: string, body: string): Record<string, unknown> {
  return row(
    id,
    { width: fill, spacing: 16 },
    text(`${id}-n`, 'display', num),
    col(
      `${id}-c`,
      { width: fill, spacing: 8 },
      text(`${id}-t`, 'h3', title),
      text(`${id}-b`, 'body', body),
    ),
  );
}

function cell(id: string, title: string, body: string): Record<string, unknown> {
  return col(
    id,
    { width: fill, spacing: 8, padding: 24 },
    text(`${id}-t`, 'h2', title),
    text(`${id}-b`, 'body', body),
  );
}

function plate(id: string, aspect: string, title: string, tag: string): Record<string, unknown> {
  return col(
    id,
    { width: fill, spacing: 12 },
    media(`${id}-img`, 'image', aspect, { width: fill }),
    text(`${id}-t`, 'h3', title),
    text(`${id}-g`, 'caption', tag),
  );
}

function quote(id: string, body: string, name: string, role: string): Record<string, unknown> {
  return col(
    id,
    { width: fill, spacing: 24, padding: 24 },
    text(`${id}-q`, 'body', body),
    row(
      `${id}-attr`,
      { width: fill, spacing: 12, alignY: 'centerY' },
      media(`${id}-av`, 'avatar', '1:1', { width: px(40) }),
      col(
        `${id}-who`,
        { width: fill, spacing: 0 },
        text(`${id}-n`, 'small', name),
        text(`${id}-r`, 'caption', role),
      ),
    ),
  );
}

function tier(id: string, name: string, price: string, blurb: string, features: string[], cta: string): Record<string, unknown> {
  return col(
    id,
    { width: fill, spacing: 16, padding: 32 },
    text(`${id}-name`, 'h3', name),
    row(
      `${id}-price`,
      { spacing: 4, alignY: 'bottom' },
      text(`${id}-amt`, 'display', price),
      text(`${id}-per`, 'small', '/mo'),
    ),
    text(`${id}-blurb`, 'body', blurb),
    col(
      `${id}-feats`,
      { width: fill, spacing: 8 },
      ...features.map((f, i) => text(`${id}-f${i}`, 'small', f)),
    ),
    btn(`${id}-cta`, cta, { width: fill }),
  );
}

function slab(id: string, name: string, price: string, blurb: string, cta: string): Record<string, unknown> {
  return col(
    id,
    { width: fill, spacing: 16, padding: 32 },
    text(`${id}-name`, 'h2', name),
    text(`${id}-amt`, 'display', price),
    text(`${id}-blurb`, 'body', blurb),
    btn(`${id}-cta`, cta, { width: fill }),
  );
}

function planRow(id: string, name: string, blurb: string, rate: string): Record<string, unknown> {
  return row(
    id,
    { width: fill, spacing: 24, alignY: 'top' },
    col(
      `${id}-c`,
      { width: fill, spacing: 8 },
      text(`${id}-n`, 'h3', name),
      text(`${id}-b`, 'body', blurb),
    ),
    text(`${id}-rate`, 'h3', rate, { width: px(120), alignX: 'right' }),
  );
}

function qa(id: string, question: string, answer: string): Record<string, unknown> {
  return col(
    id,
    { width: fill, spacing: 8 },
    text(`${id}-q`, 'h3', question),
    text(`${id}-a`, 'body', answer),
  );
}

function linkGroup(id: string, title: string, links: string[]): Record<string, unknown> {
  return col(
    id,
    { width: fill, spacing: 12 },
    text(`${id}-h`, 'small', title),
    ...links.map((l, i) => text(`${id}-l${i}`, 'caption', l)),
  );
}

function block(id: string, title: string, body: string): Record<string, unknown> {
  return col(
    id,
    { width: fill, spacing: 8 },
    text(`${id}-t`, 'h3', title),
    text(`${id}-b`, 'body', body),
  );
}

function stat(id: string, figure: string, label: string): Record<string, unknown> {
  return col(
    id,
    { width: fill, spacing: 8 },
    text(`${id}-f`, 'display', figure),
    text(`${id}-l`, 'body', label),
  );
}
