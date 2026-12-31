import { parseArticle, articleSummary } from './article-content.js';

const sources = import.meta.glob('/src/content/writes/*.md', { query: '?raw', import: 'default', eager: true });
const articles = Object.entries(sources)
    .map(([path, source]) => parseArticle(source, path.split('/').pop().replace(/\.md$/, '')))
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));

export function getArticles() { return articles.map(articleSummary); }
export function getArticle(slug) { return articles.find(article => article.slug === slug); }
export function getAdjacentArticles(slug) {
    const index = articles.findIndex(article => article.slug === slug);
    return {
        newer: index > 0 ? articleSummary(articles[index - 1]) : null,
        older: index >= 0 && index < articles.length - 1 ? articleSummary(articles[index + 1]) : null
    };
}
