import {describe, expect, test} from 'bun:test';
import {existsSync, readFileSync} from 'node:fs';
import {renderPostInteractiveWidget} from '../server/templates/interactive-widgets';

const LABS: Record<string, string> = {
  'babblescribe-private-voice-typing': 'babblescribe-lab',
  'healthforce-snowflake-anthropic-hackathon': 'healthforce-lab',
  'recall-storm-gemini-hackathon': 'recall-lab',
  'text-to-sql-agent': 'sql-agent-lab',
};

const template = readFileSync('server/templates/interactive-widgets.ts', 'utf8');
const labsCss = readFileSync('src/styles/labs.css', 'utf8');

const LEGACY_PATH = 'src/styles/legacy-tokens.css';
// Frozen copy of the names the compat file defined, so the check survives its deletion at integration.
const LEGACY_NAMES = ['--font-family-display', '--ink-solid', '--ink-solid-hover', '--ink-on-solid', '--muted', '--emerald', '--emerald-muted', '--emerald-border', '--warn-accent', '--warn-muted', '--code-bg', '--code-head-bg', '--grid-line', '--hero-glow', '--card-shadow', '--card-shadow-hover', '--prose', '--bg', '--bg-subtle', '--text', '--text-secondary', '--text-muted', '--hairline', '--hairline-strong', '--accent-ink', '--font-mono', '--shadow-soft', '--danger', '--oss-emerald', '--oss-emerald-soft', '--oss-emerald-border', '--eng-indigo-soft', '--eng-indigo-border', '--header-prose'];
const LAB_SLUGS = Object.keys(LABS);

describe('playground templates', () => {
  for (const [slug, id] of Object.entries(LABS)) {
    test(`${slug} renders one section.interactive-lab with id ${id}`, () => {
      const html = renderPostInteractiveWidget(slug);
      expect(html.trim().startsWith('<section class="interactive-lab"')).toBe(true);
      expect(html.trim().endsWith('</section>')).toBe(true);
      expect(html.match(/<section\b/g)?.length).toBe(1);
      expect(html).toContain(`id="${id}"`);
      expect(html).not.toContain('reveal-on-scroll');
      expect(html).toMatch(/<h2 class="title-sub lab-title"/);
    });
  }

  test('a slug without a playground renders nothing', () => {
    expect(renderPostInteractiveWidget('anything-else')).toBe('');
    expect(renderPostInteractiveWidget('')).toBe('');
  });

  test('the retired release banner is gone from the template', () => {
    expect(template).not.toContain('renderPostInteractiveBanner');
    expect(template).not.toContain('lib/posts');
    expect(Object.keys(require('../server/templates/interactive-widgets'))).toEqual(['renderPostInteractiveWidget']);
  });

  test('the template holds no reveal-on-scroll class', () => {
    expect(template).not.toContain('reveal-on-scroll');
  });

  test('copy has no arrows, middle dots, dashes as separators or hash signs', () => {
    for (const slug of Object.keys(LABS)) {
      const html = renderPostInteractiveWidget(slug);
      expect(html).not.toMatch(/[→←·–—×]/);
      expect(html).not.toMatch(/#\w/);
      expect(html).not.toMatch(/status-dot|lab-kicker|bf-case-tag|wave/);
    }
  });

  test('scenario choices are buttons that carry aria-pressed', () => {
    for (const slug of ['healthforce-snowflake-anthropic-hackathon', 'recall-storm-gemini-hackathon', 'text-to-sql-agent']) {
      const html = renderPostInteractiveWidget(slug);
      const buttons = html.match(/<button\b[^>]*>/g) ?? [];
      expect(buttons.length).toBeGreaterThan(1);
      for (const button of buttons) expect(button).toContain('aria-pressed=');
    }
  });

  test('the script hooks stay in the markup', () => {
    const babble = renderPostInteractiveWidget('babblescribe-private-voice-typing');
    for (const hook of ['data-bf-tab', 'data-bf-panel', 'data-bf-case', 'data-bf-sim', 'bf-privacy-switch', 'bf-route-status', 'data-node="server"']) {
      expect(babble).toContain(hook);
    }
    expect(renderPostInteractiveWidget('healthforce-snowflake-anthropic-hackathon')).toContain('data-hf-role');
    expect(renderPostInteractiveWidget('recall-storm-gemini-hackathon')).toContain('data-rs-stage');
    expect(renderPostInteractiveWidget('text-to-sql-agent')).toContain('data-sql-q');
  });
});

describe('labs.css', () => {
  test('uses no raw colour', () => {
    expect(labsCss).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(labsCss).not.toMatch(/\b(rgb|rgba|hsl|hsla|oklch|color-mix)\(/i);
  });

  test('keeps to the Register rules', () => {
    expect(labsCss).not.toMatch(/text-transform|letter-spacing|gradient|box-shadow|@keyframes|animation|transition/);
    expect(labsCss).not.toMatch(/font-size:\s*(?!\s|var\(--fs-)/);
    expect(labsCss).not.toMatch(/border-radius:\s*(?!\s|var\(--r(-sm|-lg)?\))/);
    expect(labsCss).not.toMatch(/--font-mono|font-family:\s*(?!\s|var\(--font-code\))/);
  });
});

describe('playground scripts, frame and styles', () => {
  test('every element the scripts look up exists in the markup', () => {
    for (const slug of LAB_SLUGS) {
      const html = renderPostInteractiveWidget(slug);
      const cut = html.indexOf('<script>');
      const markup = html.slice(0, cut), script = html.slice(cut);
      const ids = [...script.matchAll(/getElementById\('([^']+)'\)/g)].map(m => m[1]);
      expect(ids.length).toBeGreaterThan(4);
      for (const id of ids) expect(markup, id).toContain(`id="${id}"`);
      for (const [, sel] of script.matchAll(/querySelector(?:All)?\('\[([^\]]+)\]'\)/g)) expect(markup, sel).toContain(sel.includes('=') ? sel : sel + '=');
    }
  });

  test('every choice carries aria-pressed and the scripts keep it in step', () => {
    for (const slug of LAB_SLUGS) {
      const html = renderPostInteractiveWidget(slug);
      const choices = html.match(/<button\b[^>]*\blab-choice\b[^>]*>/g) ?? [];
      expect(choices.length).toBeGreaterThan(1);
      for (const choice of choices) expect(choice).toMatch(/aria-pressed="(true|false)"/);
      expect(choices.some(choice => choice.includes('aria-pressed="true"'))).toBe(true);
      const handlers = html.match(/classList\.toggle\('active', b === btn\)/g) ?? [];
      const synced = html.match(/setAttribute\('aria-pressed', String\(b === btn\)\)/g) ?? [];
      expect(handlers.length).toBeGreaterThan(0);
      expect(synced.length).toBe(handlers.length);
    }
  });

  test('each playground opens with a title and one sentence', () => {
    for (const slug of LAB_SLUGS) expect(renderPostInteractiveWidget(slug)).toMatch(/<h2 class="title-sub lab-title"[^>]*>[^<]+<\/h2>\s*<p class="lab-lead">[^<]+<\/p>/);
  });

  test('the root keeps the pinned frame', () => {
    const root = labsCss.match(/\.interactive-lab \{([^}]*)\}/)?.[1] ?? '';
    for (const decl of ['max-width: var(--wide)', 'margin-block: 48px', 'padding: 24px', 'background: var(--sunken)', 'border: 1px solid var(--border)', 'border-radius: var(--r)', 'var(--font-ui)', 'var(--fs-meta)']) expect(root, decl).toContain(decl);
  });

  test('labs.css uses no legacy token name, with or without the compat file', () => {
    const fromFile = existsSync(LEGACY_PATH) ? [...readFileSync(LEGACY_PATH, 'utf8').matchAll(/(--[a-z0-9-]+)\s*:/gi)].map(m => m[1]) : [];
    const names = new Set([...LEGACY_NAMES, ...fromFile]);
    expect(names.size).toBeGreaterThan(30);
    for (const name of names) expect(new RegExp(`${name}(?![a-z0-9-])`, 'i').test(labsCss), name).toBe(false);
  });

  test('labs.css sets no raw size or mono face through the font shorthand, and no named colour', () => {
    expect(labsCss).not.toMatch(/font:[^;}]*\d(px|rem|em)\b/);
    expect(labsCss).not.toMatch(/\b(monospace|ui-monospace|Menlo|Consolas)\b/);
    expect(labsCss).not.toMatch(/color:\s*(white|black|red|green|blue|gray|grey|orange|yellow|purple|navy|teal|silver)\b/i);
  });
});

describe('review fixes', () => {
  test('the routing steps live inside the headings, with no kicker line', () => {
    const html = renderPostInteractiveWidget('babblescribe-private-voice-typing');
    expect(html).not.toContain('<p class="lab-node-step">');
    for (const n of [1, 2, 3]) expect(html).toContain(`<span class="lab-node-step">Priority ${n}:</span>`);
  });

  test('the switch is named as the post names it', () => {
    expect(renderPostInteractiveWidget('babblescribe-private-voice-typing')).not.toContain('Phone &amp; my server');
  });

  test('the offline route trace uses the app label Notes', () => {
    const html = renderPostInteractiveWidget('babblescribe-private-voice-typing');
    expect(html).not.toContain('History');
    expect(html).not.toMatch(/history/i);
    expect(html).not.toContain('verified');
    expect(html).toContain('Notes stay encrypted on the device');
  });

  test('Tamil runs get lang="ta" and the routing panel is not hidden in markup', () => {
    const html = renderPostInteractiveWidget('babblescribe-private-voice-typing');
    expect(html).toContain("span.lang = 'ta'");
    expect(html).not.toMatch(/data-bf-panel="routing"[^>]*\bhidden\b/);
  });

  test('headings balance and code keeps the caption floor', () => {
    expect(labsCss).toMatch(/:where\(h2, h3\) \{ text-wrap: balance; \}/);
    expect(labsCss).toMatch(/max-width: 639\.98px\) \{\s*\.interactive-lab code \{ font-size: var\(--fs-caption\)/);
  });

  const html2 = renderPostInteractiveWidget('babblescribe-private-voice-typing');
  const script = html2.slice(html2.lastIndexOf('<script>'));

  test('the script hides the inactive panel on load, because the markup no longer does', () => {
    expect(html2).not.toMatch(/data-bf-panel="routing"[^>]*\bhidden\b/);
    expect(script).toContain("panels.forEach(p => { p.hidden = !p.classList.contains('active'); });");
    expect(html2.match(/class="lab-panel active"/g)?.length).toBe(1);
  });

  test('every Tamil run of the dictation cases lands in a lang="ta" part, and nothing else does', () => {
    const run = new RegExp(script.match(/const TAMIL_RUN = \/(.+)\/;/)?.[1] ?? '(?!)');
    const cases = new Function('return ' + (script.match(/const cases = (\[[\s\S]*?\n\s*\]);/)?.[1] ?? '[]'))() as Record<string, string>[];
    expect(cases.length).toBe(4);
    let tamilParts = 0;
    for (const item of cases) for (const text of Object.values(item)) text.split(run).forEach((part, i) => {
      if (i % 2) { tamilParts++; expect(part).toMatch(/^[\u0B80-\u0BFF]/); expect(part).not.toMatch(/[A-Za-z]/); }
      else expect(part).not.toMatch(/[\u0B80-\u0BFF]/);
    });
    expect(tamilParts).toBe(8);
    // every sink that can receive Tamil goes through the helper
    for (const sink of ['setText(rawEl, c.raw)', 'setText(oldOutEl, c.oldOut)', 'setText(newOutEl, c.newOut)', "appendText(el, ' ' + text)"]) expect(script, sink).toContain(sink);
    expect(script).not.toMatch(/(rawEl|oldOutEl|newOutEl)\.textContent = c\./);
    expect(html2).toContain('<span class="lab-choice-sample" lang="ta">');
  });

  // Goes with the labs.css change in labs-round2.diff (it fails on 87ce6db, which has no such rule).
  test('with scripts on, the inactive panel is hidden by CSS before the script runs, and paragraphs are capped', () => {
    expect(labsCss).toMatch(/@media \(scripting: enabled\) \{\s*\.interactive-lab \.lab-panel:not\(\.active\) \{ display: none; \}/);
    expect(labsCss).toMatch(/\.interactive-lab :where\(p\) \{ max-width: 29rem; text-wrap: pretty; \}/);
  });
});

describe('playground truth and first paint', () => {
  const widget = (slug: string) => renderPostInteractiveWidget(slug);
  const text = (html: string, id: string) => {
    const m = html.match(new RegExp(`id="${id}"[^>]*>([\\s\\S]*?)</(?:p|h3)>`));
    return (m?.[1] ?? '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
  };
  const scriptOf = (html: string) => html.slice(html.lastIndexOf('<script>'));
  const items = (html: string, name: string) => new Function('return ' + (scriptOf(html).match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\n\\s*\\]);`))?.[1] ?? '[]'))() as Record<string, string | boolean>[];

  test('the text to SQL speed line is the post line, in the markup and the script', () => {
    const html = widget('text-to-sql-agent');
    const line = 'Replaced a five step SSH, kubectl exec and psql ritual with one question, answered in about 4 to 6 seconds on my own hardware.';
    expect(html.split(line).length - 1).toBe(2);
    expect(html).not.toMatch(/2-second|100% on local|5-step/);
  });

  test('HealthForce says most likely, asks to confirm, and gives no timing', () => {
    const html = widget('healthforce-snowflake-anthropic-hackathon');
    const line = 'Most likely patient 884912 (Marcus Vance); confirm identity. Blood type on file: AB+. Alert: penicillin allergy.';
    expect(html.split(line).length - 1).toBe(2);
    expect(html).not.toMatch(/&lt;1\.2s|1\.2s|Matched patient|Pre-staged/);
  });

  test('no playground keeps a number the posts do not state', () => {
    const all = LAB_SLUGS.map(widget).join('\n');
    for (const bad of ['v0.15.0', 'Unit 42', 'aztreonam', 'Ceftriaxone', 'SQLCipher', 'hardware-enforced', '100% offline', 'audit-grade', 'production ready', 'Zero risk', '14 new likes', 'AST']) expect(all, bad).not.toContain(bad);
  });

  const pairs: [string, string, [string, string][]][] = [
    ['babblescribe-private-voice-typing', 'cases', [['bf-raw-text', 'raw'], ['bf-old-output', 'oldOut'], ['bf-new-output', 'newOut'], ['bf-old-reason', 'oldWhy'], ['bf-new-reason', 'newWhy']]],
    ['healthforce-snowflake-anthropic-hackathon', 'roles', [['hf-role-title', 'title'], ['hf-voice-input', 'voice'], ['hf-rbac-note', 'rbac'], ['hf-agent-output', 'out'], ['hf-agent-detail', 'detail']]],
    ['recall-storm-gemini-hackathon', 'stages', [['rs-left-title', 'lTitle'], ['rs-left-out', 'lOut'], ['rs-left-why', 'lWhy'], ['rs-right-title', 'rTitle'], ['rs-right-out', 'rOut'], ['rs-right-why', 'rWhy']]],
    ['text-to-sql-agent', 'items', [['sql-query-out', 'qOut'], ['sql-guard-why', 'qWhy'], ['sql-answer-out', 'aOut'], ['sql-answer-why', 'aWhy']]],
  ];
  for (const [slug, name, fields] of pairs) {
    test(`${slug}: first paint equals what the script renders for the first choice`, () => {
      const html = widget(slug);
      const first = items(html, name)[0];
      expect(first).toBeTruthy();
      for (const [id, key] of fields) {
        let want = String(first[key]);
        const got = text(html, id);
        if (key === 'oldWhy' || key === 'newWhy') want = `${first[key === 'oldWhy' ? 'oldTag' : 'newTag']} ${want}`;
        expect(got, id).toBe(want);
      }
    });
  }

  test('BabbleScribe keeps one instruction sentence in the correction panel', () => {
    const html = widget('babblescribe-private-voice-typing');
    expect(html).toContain('Each case runs through the cleanup instructions and the guard that keeps your meaning.');
    expect(html).not.toContain('Tap a real dictation below');
  });

  test('Tamil output carries lang="ta" and non-Tamil output does not', () => {
    const html = widget('babblescribe-private-voice-typing');
    expect(html).toContain('<span class="lab-choice-sample" lang="ta">');
    expect(html).toContain("span.lang = 'ta'");
    // setText clears the element first, so a later non-Tamil case leaves no stale lang span
    expect(html).toMatch(/function setText\(el, text\) \{\s*el\.textContent = '';/);
  });
});
