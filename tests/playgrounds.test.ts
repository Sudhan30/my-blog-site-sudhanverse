import {describe, expect, test} from 'bun:test';
import {readFileSync} from 'node:fs';
import {renderPostInteractiveBanner, renderPostInteractiveWidget} from '../server/templates/interactive-widgets';
import type {Post} from '../server/lib/posts';

const LABS: Record<string, string> = {
  'babblescribe-private-voice-typing': 'babblescribe-lab',
  'healthforce-snowflake-anthropic-hackathon': 'healthforce-lab',
  'recall-storm-gemini-hackathon': 'recall-lab',
  'text-to-sql-agent': 'sql-agent-lab',
};

const template = readFileSync('server/templates/interactive-widgets.ts', 'utf8');
const labsCss = readFileSync('src/styles/labs.css', 'utf8');
const legacyCss = readFileSync('src/styles/legacy-tokens.css', 'utf8');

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

  test('the release banner is retired and renders nothing', () => {
    for (const category of ['open-source', 'engineering', 'hackathon']) {
      const post = {slug: 'a', title: 'A', category, version: '1.0', license: 'MIT', releaseUrl: 'https://x.test', repoUrl: 'https://y.test'} as unknown as Post;
      expect(renderPostInteractiveBanner(post)).toBe('');
    }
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
  test('uses no legacy token name', () => {
    const names = [...legacyCss.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map(match => match[1]);
    expect(names.length).toBeGreaterThan(10);
    for (const name of new Set(names)) {
      // A name must not appear as a whole custom property (so --ink is fine next to --ink-solid).
      const reader = new RegExp(`${name}(?![a-z0-9-])`, 'i');
      expect(reader.test(labsCss), name).toBe(false);
    }
  });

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
