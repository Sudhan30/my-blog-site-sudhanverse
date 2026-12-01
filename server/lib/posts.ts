import { readdir, readFile } from "fs/promises";
import { join } from "path";
import matter from "gray-matter";

// Resolved from the working directory so it works the same under Node, Bun and the Astro build
const CONTENT_DIR = join(process.cwd(), "content", "posts");

export type PostCategory = "open-source" | "hackathon" | "engineering";

export interface CategoryMeta {
    id: PostCategory;
    slug: string;
    /** The one display name: "Engineering", "Hackathons", "Open source". */
    name: string;
    /** The sentence for the page and its meta description. "{n}" stands for the post count; use describeCategory(). */
    sentence: string;
    /** Aliases of `name`, kept so existing callers compile until their packages are rebuilt. */
    label: string;
    shortLabel: string;
    title: string;
    /** The sentence with "{n}" replaced by "The". Prefer describeCategory(id, count). */
    description: string;
    /** Retired: always empty. */
    kicker: string;
}

function category(id: PostCategory, slug: string, name: string, sentence: string): CategoryMeta {
    return {
        id, slug, name, sentence,
        label: name, shortLabel: name, title: name,
        description: sentence.replace("{n}", "The"),
        kicker: ""
    };
}

export const CATEGORY_META: Record<PostCategory, CategoryMeta> = {
    "open-source": category("open-source", "open-source", "Open source",
        "{n} posts about open source work."),
    "hackathon": category("hackathon", "hackathons", "Hackathons",
        "{n} hackathon builds, written up with what worked and what broke."),
    "engineering": category("engineering", "engineering", "Engineering",
        "{n} build logs: apps, AI systems and the infrastructure behind my sites.")
};

/** The category sentence with the real post count, for the page and its meta description. */
export function describeCategory(id: PostCategory, count: number): string {
    if (id === "open-source") {
        if (count === 0) return "Nothing here yet.";
        if (count === 1) return "1 post about open source work.";
    }
    if (count === 1) {
        if (id === "engineering") return "1 build log: apps, AI systems and the infrastructure behind my sites.";
        if (id === "hackathon") return "1 hackathon build, written up with what worked and what broke.";
    }
    return CATEGORY_META[id].sentence.replace("{n}", String(count));
}

export interface Post {
    slug: string;
    title: string;
    date: string;
    category: PostCategory;
    tags: string[];
    excerpt: string;
    content: string;
    readTime?: number;
    cover?: string;
    video?: string;
    poster?: string;
    captions?: string;
    featured?: boolean;
    badge?: string;
    event?: string;
    repoUrl?: string;
    releaseUrl?: string;
    version?: string;
    license?: string;
    highlights?: string[];
    /** Optional "updated" date from frontmatter (ISO string). */
    updated?: string;
}

export interface PostIndex {
    posts: Omit<Post, "content">[];
    tags: Record<string, number>;
    categories: Record<PostCategory, number>;
}

let cachedPosts: Post[] | null = null;
let cachedIndex: PostIndex | null = null;

function inferCategory(data: Record<string, any>): PostCategory {
    const raw = String(data.category || "").toLowerCase().trim();
    if (raw === "open-source" || raw === "opensource") return "open-source";
    if (raw === "hackathon" || raw === "hackathons") return "hackathon";
    if (raw === "engineering" || raw === "blog" || raw === "regular") return "engineering";

    const tags: string[] = Array.isArray(data.tags) ? data.tags.map((t: any) => String(t).toLowerCase()) : [];
    if (tags.includes("open-source") || data.repoUrl) return "open-source";
    if (tags.includes("hackathon") || String(data.event ?? "").toLowerCase().includes("hackathon")) return "hackathon";
    return "engineering";
}

/** Keep a URL front matter value only when it is a root relative path or an https URL. */
function safeUrl(value: unknown): string | undefined {
    if (typeof value !== "string") return undefined;
    // Browsers read a backslash, tab or newline as part of the scheme or slashes, so none may appear.
    if (/[\\\x00-\x20]/.test(value)) return undefined;
    if (value.startsWith("/") && !value.startsWith("//")) return value;
    if (value.startsWith("https://")) {
        // The post page builds a share image URL from this value, so it must parse and name a host.
        if (!URL.canParse(value)) return undefined;
        const u = new URL(value);
        return u.protocol === "https:" && u.hostname ? value : undefined;
    }
    return undefined;
}

/** Read one post file. Returns null (after logging) for a file that must not be parsed. */
async function loadPost(file: string): Promise<Post | null> {
    const content = await readFile(join(CONTENT_DIR, file), "utf-8");
    // gray-matter evaluates code front matter such as `---js`: only plain `---` is accepted.
    const firstLine = content.replace(/^\uFEFF/, "").split("\n", 1)[0].replace(/\r$/, "");
    if (firstLine !== "---") {
        console.error(`posts: skipped ${file}: front matter must open with a plain --- line`);
        return null;
    }
    // An options object keeps gray-matter's parse cache out of the way.
    const { data, content: body } = matter(content, {});

    const updated = data.updated ? new Date(data.updated) : null;
    const parsedDate = data.date ? new Date(data.date) : null;
    const validDate = parsedDate && !Number.isNaN(parsedDate.getTime());
    if (!validDate) console.error(`posts: ${file} has a missing or unreadable date, using now`);
    const date = validDate ? parsedDate : new Date();
    const tags: string[] = Array.isArray(data.tags)
        ? data.tags.map(String)
        : typeof data.tags === "string" && data.tags.trim() ? [data.tags.trim()] : [];
    return {
        slug: String(data.slug ?? file.replace(".md", "")),
        title: String(data.title ?? "Untitled"),
        date: date.toISOString(),
        category: inferCategory(data),
        tags,
        excerpt: typeof data.excerpt === "string" && data.excerpt.trim() ? data.excerpt : body.slice(0, 160) + "...",
        content: body,
        readTime: typeof data.readTime === "number" ? data.readTime : undefined,
        cover: safeUrl(data.cover),
        video: safeUrl(data.video),
        poster: safeUrl(data.poster),
        captions: safeUrl(data.captions),
        featured: data.featured === true,
        badge: data.badge == null ? undefined : String(data.badge),
        event: data.event == null ? undefined : String(data.event),
        repoUrl: safeUrl(data.repoUrl),
        releaseUrl: safeUrl(data.releaseUrl),
        version: typeof data.version === "string" || typeof data.version === "number" ? String(data.version) : undefined,
        license: typeof data.license === "string" || typeof data.license === "number" ? String(data.license) : undefined,
        highlights: Array.isArray(data.highlights) ? data.highlights.map(String) : [],
        updated: updated && !Number.isNaN(updated.getTime()) ? updated.toISOString() : undefined
    };
}

export async function getAllPosts(): Promise<Post[]> {
    if (cachedPosts) return cachedPosts;

    const files = await readdir(CONTENT_DIR);
    const mdFiles = files.filter(f => f.endsWith(".md"));

    const posts: Post[] = [];
    for (const file of mdFiles) {
        try {
            const post = await loadPost(file);
            if (post) posts.push(post);
        } catch (error) {
            console.error(`posts: skipped ${file}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    // Sort by date descending
    posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
    cachedPosts = posts;
    return posts;
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
    const posts = await getAllPosts();
    return posts.find(p => p.slug === slug) || null;
}

export async function getPostIndex(): Promise<PostIndex> {
    if (cachedIndex) return cachedIndex;

    const posts = await getAllPosts();
    const tags: Record<string, number> = {};
    const categories: Record<PostCategory, number> = {
        "open-source": 0,
        "hackathon": 0,
        "engineering": 0
    };

    for (const post of posts) {
        categories[post.category] = (categories[post.category] || 0) + 1;
        for (const tag of post.tags) {
            tags[tag] = (tags[tag] || 0) + 1;
        }
    }

    cachedIndex = {
        posts: posts.map(({ content, ...rest }) => rest),
        tags,
        categories
    };

    return cachedIndex;
}

export async function getPostsByTag(tag: string): Promise<Omit<Post, "content">[]> {
    const index = await getPostIndex();
    return index.posts.filter(p => p.tags.includes(tag));
}

export async function getPostsByCategory(category: PostCategory): Promise<Omit<Post, "content">[]> {
    const index = await getPostIndex();
    return index.posts.filter(p => p.category === category);
}

export async function getRelatedPosts(slug: string, limit = 3): Promise<Omit<Post, "content">[]> {
    const index = await getPostIndex();
    const current = index.posts.find(p => p.slug === slug);
    if (!current) return [];

    const currentTags = new Set(current.tags.map(t => t.toLowerCase()));
    return index.posts
        .filter(p => p.slug !== slug)
        .map(candidate => {
            const sharedTags = candidate.tags.filter(t => currentTags.has(t.toLowerCase())).length;
            const sameCategory = candidate.category === current.category ? 1.5 : 0;
            return { candidate, score: sharedTags * 2 + sameCategory };
        })
        .sort((a, b) =>
            b.score - a.score ||
            new Date(b.candidate.date).getTime() - new Date(a.candidate.date).getTime() ||
            a.candidate.slug.localeCompare(b.candidate.slug)
        )
        .slice(0, limit)
        .map(entry => entry.candidate);
}

export function resolveCategorySlug(slug: string): PostCategory | null {
    const normalized = slug.toLowerCase().trim();
    if (normalized === "open-source" || normalized === "opensource") return "open-source";
    if (normalized === "hackathon" || normalized === "hackathons") return "hackathon";
    if (normalized === "engineering" || normalized === "blog" || normalized === "posts" || normalized === "writing") return "engineering";
    return null;
}

export function clearCache() {
    cachedPosts = null;
    cachedIndex = null;
}
