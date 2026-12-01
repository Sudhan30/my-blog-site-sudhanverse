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
function wrapTamil(html: string): string {
    return html
        .split(/(<[^>]*>)/)
        .map((part, index) => (index % 2 === 1 ? part : part.replace(/[\u0B80-\u0BFF]+/g, '<span lang="ta">$&</span>')))
        .join("");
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
    // With two or more captioned figures each gets an id and a numbered caption link.
    const imagesIn = (run: string) => run.match(/<img [^>]*>/g) ?? [];
    let captioned = 0;
    html.replace(IMG_RUN, (_m, run: string) => {
        for (const img of imagesIn(run)) if (altOf(img)) captioned++;
        return "";
    });
    const numbered = captioned >= 2;
    let figure = 0;
    html = html.replace(IMG_RUN, (_m, run: string) =>
        imagesIn(run)
            .map((img) => {
                const alt = altOf(img);
                if (!alt) return `<figure class="prose-figure">${img}</figure>`;
                const caption = smartPunctuation(decodeQuotes(alt));
                if (!numbered) return `<figure class="prose-figure">${img}<figcaption>${caption}</figcaption></figure>`;
                figure++;
                return `<figure class="prose-figure" id="fig-${figure}">${img}<figcaption><a class="link-inline" href="#fig-${figure}">Fig. ${figure}.</a> ${caption}</figcaption></figure>`;
            })
            .join("")
    );

    html = wrapTamil(html);

    return { html, headings };
}
