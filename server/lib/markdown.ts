import { marked, type Tokens } from "marked";
import { createHighlighter, type Highlighter, type ThemeRegistrationRaw } from "shiki";
import { smartPunctuation } from "../../src/lib/punctuation";

marked.use({
    gfm: true,
    breaks: false,
});

export interface HeadingItem {
    id: string;
    label: string;
    level: 2 | 3;
}

const SUPPORTED_LANGS = [
    "typescript",
    "javascript",
    "tsx",
    "jsx",
    "sql",
    "yaml",
    "bash",
    "json",
    "dockerfile",
    "python",
    "kotlin",
    "hcl",
    "css",
    "html",
    "markdown",
    "xml",
    "ini",
    "diff",
] as const;

const LANG_ALIASES: Record<string, string> = {
    ts: "typescript",
    js: "javascript",
    sh: "bash",
    shell: "bash",
    zsh: "bash",
    yml: "yaml",
    py: "python",
    kt: "kotlin",
    tf: "hcl",
    terraform: "hcl",
    md: "markdown",
    docker: "dockerfile",
    postgres: "sql",
    postgresql: "sql",
    psql: "sql",
    conf: "ini",
    env: "ini",
    toml: "ini",
};

const LANG_LABELS: Record<string, string> = {
    typescript: "TypeScript",
    javascript: "JavaScript",
    tsx: "TSX",
    jsx: "JSX",
    sql: "SQL",
    yaml: "YAML",
    bash: "Shell",
    json: "JSON",
    dockerfile: "Dockerfile",
    python: "Python",
    kotlin: "Kotlin",
    hcl: "HCL",
    css: "CSS",
    html: "HTML",
    markdown: "Markdown",
    xml: "XML",
    ini: "Config",
    diff: "Diff",
    text: "Plain text",
};

// Two small themes whose colours are token references. The code palette has one source
// (tokens.css) and follows the theme even with scripts off. Comments are not italic.
function codeTheme(name: string, type: "light" | "dark"): ThemeRegistrationRaw {
    const rule = (scope: string[], foreground: string) => ({ scope, settings: { foreground } });
    return {
        name,
        type,
        fg: "var(--ink)",
        bg: "var(--sunken)",
        settings: [
            rule(["comment", "punctuation.definition.comment"], "var(--ink-3)"),
            rule(["keyword", "storage", "storage.type", "storage.modifier", "keyword.control", "keyword.operator.new", "constant.language", "variable.language"], "var(--accent)"),
            rule(["string", "string.quoted", "punctuation.definition.string", "markup.inserted"], "var(--ok)"),
            rule(["constant.numeric", "entity.name.function", "entity.name.type", "entity.name.class", "support", "meta.property-name", "entity.name.tag", "variable.parameter"], "var(--ink-2)"),
            rule(["punctuation", "meta.brace", "keyword.operator"], "var(--ink-2)"),
        ],
    };
}
const LIGHT_THEME = codeTheme("register-light", "light");
const DARK_THEME = codeTheme("register-dark", "dark");

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighter(): Promise<Highlighter> {
    if (!highlighterPromise) {
        highlighterPromise = createHighlighter({
            themes: [LIGHT_THEME, DARK_THEME],
            langs: [...SUPPORTED_LANGS],
        });
    }
    return highlighterPromise;
}

const stripTags = (s: string) => s.replace(/<[^>]*>/g, "");
const decode = (s: string) =>
    s
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");
const escapeAttr = (s: string) =>
    s
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

function slugify(text: string): string {
    return (
        decode(stripTags(text))
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, "")
            .trim()
            .replace(/\s+/g, "-")
            .replace(/-+/g, "-") || "section"
    );
}

const CALLOUT_LABELS: Record<string, string> = {
    NOTE: "Note",
    IMPORTANT: "Key Decision",
    TIP: "Engineering Tip",
    WARNING: "Trade-off & Caveat",
    CAUTION: "Caution",
};

function normalizeLang(raw?: string): { lang: string; label: string } {
    const token = (raw || "").trim().toLowerCase().split(/\s+/)[0] || "";
    if (!token) return { lang: "text", label: "Code" };
    const mapped = LANG_ALIASES[token] || token;
    if ((SUPPORTED_LANGS as readonly string[]).includes(mapped)) {
        return { lang: mapped, label: LANG_LABELS[mapped] || mapped.toUpperCase() };
    }
    return { lang: "text", label: token.length <= 12 ? token.toUpperCase() : "Code" };
}

// Typographic quotes and ellipses go through a marked walkTokens hook that only touches
// inline text tokens. Code spans, raw HTML, images and escapes are never changed, and
// marked keeps escaping text itself (we never mark text as already escaped).
// Inline tokens of one block are joined so a quote around an emphasis still pairs up. A
// code span, raw HTML or an image counts as a word (the marker below), so a quote beside
// it picks the right direction. The smart text is then cut back into the original tokens
// by walking both strings together: smartypants only swaps one quote character for
// another and turns "..." into one ellipsis character.
const OTHER = "QZXO";
const RAW_OPEN = /^<(code|kbd|samp|pre|script|style)\b/i;
const RAW_CLOSE = /^<\/(code|kbd|samp|pre|script|style)\s*>/i;
const decodeQuotes = (s: string) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'");

function smoothInline(tokens: Tokens.Generic[] | undefined): void {
    if (!tokens || tokens.length === 0) return;
    const leaves: Tokens.Generic[] = [];
    const parts: string[] = [];
    const owner: (Tokens.Generic | null)[] = [];
    // Text between raw <code>, <kbd>, <samp>, <pre>, <script> or <style> tags stays as typed.
    let raw = 0;
    const skip = (text: string) => { parts.push(text); owner.push(null); };
    const gather = (list: Tokens.Generic[]) => {
        for (const t of list) {
            if (t.type === "html") {
                const tag = String(t.raw);
                if (RAW_OPEN.test(tag)) { raw++; skip(OTHER); }
                else if (RAW_CLOSE.test(tag)) { raw = Math.max(0, raw - 1); skip(""); }
                else skip(/^<br\b/i.test(tag) ? "\n" : ""); // a raw br is a break; other inline tags have no text
            } else if (raw > 0) {
                skip("");
            } else if (t.type === "br") {
                skip("\n"); // a hard break is white space, not a word
            } else if (t.type === "link" && !String(t.raw).startsWith("[")) {
                skip(OTHER); // an autolink shows its own URL: leave it as typed
            } else if (t.type === "text" && !t.tokens) {
                leaves.push(t);
                parts.push(decodeQuotes(t.text));
                owner.push(t);
            } else if (t.tokens && ["em", "strong", "link", "del", "text"].includes(t.type)) {
                gather(t.tokens as Tokens.Generic[]);
            } else {
                skip(OTHER);
            }
        }
    };
    gather(tokens);
    if (leaves.length === 0) return;
    if (parts.some((part, index) => owner[index] && part.includes("QZX"))) return;
    const joined = parts.join("");
    const smart = smartPunctuation(joined);
    if (smart === joined) return;
    // Map each original offset to its offset in the smart text.
    const mapped: number[] = new Array(joined.length + 1);
    let i = 0;
    let j = 0;
    while (i < joined.length) {
        mapped[i] = j;
        if (joined[i] === smart[j]) { i++; j++; continue; }
        if (smart[j] === "\u2026") {
            const dots = /^(\.\.\.|\. \. \.)/.exec(joined.slice(i));
            if (!dots) return;
            for (let k = 1; k < dots[0].length; k++) mapped[i + k] = j + 1;
            i += dots[0].length;
            j += 1;
            continue;
        }
        if (/["']/.test(joined[i])) { i++; j++; continue; }
        return;
    }
    mapped[joined.length] = j;
    if (j !== smart.length) return;
    let offset = 0;
    parts.forEach((part, index) => {
        const leaf = owner[index];
        if (leaf) leaf.text = smart.slice(mapped[offset], mapped[offset + part.length]);
        offset += part.length;
    });
}

const smartWalk = (token: Tokens.Generic): void => {
    if (token.type === "paragraph" || token.type === "heading" || (token.type === "text" && token.tokens)) {
        smoothInline(token.tokens as Tokens.Generic[]);
    } else if (token.type === "table") {
        for (const cell of token.header as Tokens.TableCell[]) smoothInline(cell.tokens as Tokens.Generic[]);
        for (const row of token.rows as Tokens.TableCell[][]) for (const cell of row) smoothInline(cell.tokens as Tokens.Generic[]);
    }
};

const LINK_ICON =
    '<svg class="heading-anchor-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5"/></svg>';

const IMG_RUN = /<p>\s*((?:<img [^>]*>\s*(?:<br\s*\/?>\s*)?)+)<\/p>/g;
const altOf = (img: string) => /\balt="([^"]*)"/.exec(img)?.[1] ?? "";

// Tamil runs get their own language so screen readers and the font fallback pick it up.
// Only text is wrapped. A linear scan walks the tags: a tag is skipped as a whole, with quoted
// attribute values kept intact (a ">" inside an attribute does not end the tag), and comments,
// script and style bodies are skipped too. A tag, comment or script that never ends leaves the
// rest of the input as written. No backtracking regex is involved, so hostile input stays fast.
const SCRIPT_CLOSE = /<\/script[\s/>]/gi;
const STYLE_CLOSE = /<\/style[\s/>]/gi;
export function wrapTamil(html: string): string {
    if (!/[\u0B80-\u0BFF]/.test(html)) return html;
    const wrap = (text: string) => text.replace(/[\u0B80-\u0BFF]+/g, '<span lang="ta">$&</span>');
    let out = "";
    let text = 0;
    let i = html.indexOf("<");
    while (i !== -1) {
        let end = -1;
        if (html.startsWith("<!--", i)) {
            const close = html.indexOf("-->", i + 4);
            end = close === -1 ? -1 : close + 3;
        } else if (/^<(script|style)[\s/>]/i.test(html.slice(i, i + 8))) {
            // A case insensitive regex, not toLowerCase: lowercasing can change the string length.
            const closer = /^<script/i.test(html.slice(i, i + 7)) ? SCRIPT_CLOSE : STYLE_CLOSE;
            closer.lastIndex = i;
            const close = closer.exec(html);
            const gt = close ? html.indexOf(">", close.index) : -1;
            end = gt === -1 ? -1 : gt + 1;
        } else if (/^<\/?[A-Za-z]/.test(html.slice(i, i + 3))) {
            let quote = "";
            for (let j = i + 1; j < html.length; j++) {
                const c = html[j];
                if (quote) {
                    if (c === quote) quote = "";
                } else if (c === '"' || c === "'") quote = c;
                else if (c === ">") {
                    end = j + 1;
                    break;
                }
            }
        } else {
            i = html.indexOf("<", i + 1);
            continue;
        }
        // Unterminated tag, comment or script: the text before it is still text, the rest stays as written.
        if (end === -1) return out + wrap(html.slice(text, i)) + html.slice(i);
        out += wrap(html.slice(text, i)) + html.slice(i, end);
        text = end;
        i = html.indexOf("<", end);
    }
    return out + wrap(html.slice(text));
}

// A link keeps its href only when it is relative or uses https, http or mailto. Any other
// scheme (javascript:, data:, a scheme hidden behind an entity) renders as plain text.
// Refused as well: backslashes, control characters and spaces anywhere, a leading //, and a
// root relative path (starting with /) that has an & before its first ? or #. Such an & can
// be a character reference for a slash, backslash or tab, which a browser reads as another
// host. A query string or fragment may still contain &.
function safeHref(href: string | null | undefined): boolean {
    if (!href || /[\\\x00-\x20]/.test(href) || href.startsWith("//")) return false;
    if (href.startsWith("/") && href.split(/[?#]/, 1)[0].includes("&")) return false;
    return /^(?:[/#]|\.\.?\/|https?:|mailto:)/i.test(href);
}

// Alt text goes into a caption as text. It is decoded in one pass (numeric references and the
// named ones that matter; any other named reference stays as written) and escaped once, so an
// alt that came from raw HTML cannot add markup and an ordinary one is not escaped twice.
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", copy: "\u00a9", hellip: "\u2026", mdash: "\u2014", ndash: "\u2013", times: "\u00d7", rarr: "\u2192", larr: "\u2190", lsquo: "\u2018", rsquo: "\u2019", ldquo: "\u201c", rdquo: "\u201d" };
const escapeText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function captionText(alt: string): string {
    let out = "";
    let last = 0;
    for (const m of alt.matchAll(/&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|([A-Za-z][A-Za-z0-9]*));/g)) {
        const code = m[1] ? Number(m[1]) : m[2] ? parseInt(m[2], 16) : null;
        const char = code !== null ? (code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : "\ufffd") : NAMED[m[3]];
        out += escapeText(alt.slice(last, m.index));
        out += char === undefined ? m[0] : escapeText(char);
        last = m.index + m[0].length;
    }
    return out + escapeText(alt.slice(last));
}

export async function renderMarkdown(content: string): Promise<{ html: string; headings: HeadingItem[] }> {
    const highlighter = await getHighlighter();
    const headings: HeadingItem[] = [];

    const renderer = new marked.Renderer();
    renderer.code = (code: string, infostring?: string) => {
        const { lang, label } = normalizeLang(infostring);
        const highlighted = highlighter.codeToHtml(code.replace(/\n$/, ""), {
            lang,
            themes: {
                light: "register-light",
                dark: "register-dark",
            },
            defaultColor: false,
        });
        return `<figure class="code-block" data-lang="${escapeAttr(lang)}"><div class="code-block-head"><span class="code-block-lang">${escapeAttr(label)}</span><button type="button" class="code-copy btn btn-text" hidden>Copy</button></div>${highlighted}</figure>`;
    };
    // Every link in a post is an inline link.
    const defaultLink = marked.Renderer.prototype.link;
    renderer.link = function (href: string, title: string | null | undefined, text: string) {
        if (!safeHref(href)) return text;
        return defaultLink.call(this, href, title, text).replace(/^<a /, '<a class="link-inline" ');
    };

    let html = marked.parse(content, { renderer, walkTokens: smartWalk }) as string;

    // Transform GitHub-style engineering callouts: > [!NOTE], > [!IMPORTANT], > [!TIP], > [!WARNING], > [!CAUTION]
    html = html.replace(
        /<blockquote>\s*<p>\[!(NOTE|IMPORTANT|TIP|WARNING|CAUTION)\](?:\s|<br\s*\/?>)+([\s\S]*?)<\/p>([\s\S]*?)<\/blockquote>/gi,
        (_m, rawType: string, firstPara: string, rest: string) => {
            const key = rawType.toUpperCase();
            const slug = key.toLowerCase();
            const title = CALLOUT_LABELS[key] || key;
            return `<aside class="callout callout-${slug}" role="note"><p class="callout-title">${title}</p><div class="callout-body"><p>${firstPara}</p>${rest}</div></aside>`;
        }
    );

    // Stable ids on h2/h3 so the table of contents and deep links stay consistent
    const seen = new Set<string>();
    const suffixes = new Map<string, number>();
    html = html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_m, levelStr: string, inner: string) => {
        const level = Number(levelStr) as 2 | 3;
        const label = decode(stripTags(inner)).trim();
        const base = slugify(inner);
        let id = base;
        let suffix = suffixes.get(base) ?? 1;
        while (seen.has(id)) id = `${base}-${++suffix}`;
        suffixes.set(base, suffix);
        seen.add(id);
        headings.push({ id, label, level });
        return `<h${level} id="${id}" class="prose-heading">${inner}<a class="heading-anchor" href="#${id}" aria-label="Copy link to ${escapeAttr(label)}">${LINK_ICON}</a></h${level}>`;
    });

    // Tables scroll sideways in a focusable region; header cells say which column they head
    const TABLE_OPEN = /<table(?:\s[^>]*)?>/g;
    const tableCount = (html.match(TABLE_OPEN) ?? []).length;
    let tableIndex = 0;
    html = html
        .replace(TABLE_OPEN, (tag) => {
            tableIndex++;
            const name = tableCount > 1 ? `Table ${tableIndex}, scrolls sideways` : "Table, scrolls sideways";
            return `<div class="table-wrap" tabindex="0" role="region" aria-label="${name}">${tag}`;
        })
        .replace(/<\/table>/g, "</table></div>")
        .replace(/<th(?![^>]*\bscope=)(?=[ >])/g, '<th scope="col"');

    // Cache-bust local SVG diagrams so CDN and mobile browsers fetch the self-contained colorful SVGs
    html = html.replace(/(src="\/assets\/images\/[^"?]+\.svg)(?:\?[^"]*)?(")/g, "$1?v=2026111901$2");

    // An svg is a diagram: Foundation draws it light in the light theme
    html = html.replace(/<img (?=[^>]*src="[^"]*\.svg(?:\?[^"]*)?")([^>]*)>/g, (_m, rest: string) =>
        /\sclass="/.test(` ${rest}`)
            ? `<img ${rest.replace(/(^|\s)class="/, '$1class="is-diagram ')}>`
            : `<img class="is-diagram" ${rest}>`);

    // A paragraph holding only images becomes figure plates. The alt text is the caption.
    // Every captioned figure gets an id and a numbered caption link, from the first one.
    const imagesIn = (run: string) => run.match(/<img [^>]*>/g) ?? [];
    let figure = 0;
    html = html.replace(IMG_RUN, (_m, run: string) =>
        imagesIn(run)
            .map((img) => {
                const alt = altOf(img);
                if (!alt) return `<figure class="prose-figure">${img}</figure>`;
                const caption = smartPunctuation(captionText(alt));
                figure++;
                return `<figure class="prose-figure" id="fig-${figure}">${img}<figcaption><a class="link-inline" href="#fig-${figure}">Fig. ${figure}.</a> ${caption}</figcaption></figure>`;
            })
            .join("")
    );

    html = wrapTamil(html);

    return { html, headings };
}
