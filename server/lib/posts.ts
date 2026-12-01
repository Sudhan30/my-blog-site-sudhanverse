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
        "Privacy-first tools, Android apps, and systems I build in the open and ship under permissive licenses."),
    "hackathon": category("hackathon", "hackathons", "Hackathons",
        "{n} hackathon builds, written up with what worked and what broke."),
    "engineering": category("engineering", "engineering", "Engineering",
        "{n} build logs: apps, AI systems and the infrastructure behind my sites.")
};

/** The category sentence with the real post count, for the page and its meta description. */
export function describeCategory(id: PostCategory, count: number): string {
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

export async function getAllPosts(): Promise<Post[]> {
    if (cachedPosts) return cachedPosts;

    const files = await readdir(CONTENT_DIR);
    const mdFiles = files.filter(f => f.endsWith(".md"));

    const posts: Post[] = [];
    for (const file of mdFiles) {
        const filePath = join(CONTENT_DIR, file);
        const content = await readFile(filePath, "utf-8");
        const { data, content: body } = matter(content);

        const updated = data.updated ? new Date(data.updated) : null;
        const parsedDate = data.date ? new Date(data.date) : null;
        const date = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : new Date();
        const tags: string[] = Array.isArray(data.tags)
            ? data.tags.map(String)
            : typeof data.tags === "string" && data.tags.trim() ? [data.tags.trim()] : [];
        posts.push({
            slug: String(data.slug ?? file.replace(".md", "")),
            title: String(data.title ?? "Untitled"),
            date: date.toISOString(),
            category: inferCategory(data),
            tags,
            excerpt: typeof data.excerpt === "string" && data.excerpt.trim() ? data.excerpt : body.slice(0, 160) + "...",
            content: body,
            readTime: data.readTime,
            cover: data.cover,
            video: data.video,
            poster: data.poster,
            captions: data.captions,
            featured: data.featured === true,
            badge: data.badge == null ? undefined : String(data.badge),
            event: data.event == null ? undefined : String(data.event),
            repoUrl: data.repoUrl,
            releaseUrl: data.releaseUrl,
            version: data.version,
            license: data.license,
            highlights: Array.isArray(data.highlights) ? data.highlights.map(String) : [],
            updated: updated && !Number.isNaN(updated.getTime()) ? updated.toISOString() : undefined
        });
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
