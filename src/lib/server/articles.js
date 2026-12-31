const sources = import.meta.glob('/src/content/writes/*.md', { query: '?essay', import: 'default', eager: true });
const articles = Object.values(sources)
    .sort(({ summary: a }, { summary: b }) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
const summaries = articles.map(article => article.summary);

export function getArticles() { return summaries; }
export function getArticle(slug) {
    const entry = articles.find(article => article.summary.slug === slug);
    return entry && { ...entry.summary, html: entry.html, headings: entry.headings };
}
export function getAdjacentArticles(slug) {
    const index = summaries.findIndex(article => article.slug === slug);
    return {
        newer: index > 0 ? summaries[index - 1] : null,
        older: index >= 0 ? summaries[index + 1] ?? null : null
    };
}
