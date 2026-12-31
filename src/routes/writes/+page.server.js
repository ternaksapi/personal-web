import { getArticles } from '$lib/server/articles.js';

export function load({ url }) {
    const articles = getArticles();
    const pageSize = 6;
    const totalPages = Math.max(1, Math.ceil(articles.length / pageSize));
    const requested = Number(url.searchParams.get('page'));
    const page = Number.isInteger(requested) ? Math.max(1, Math.min(totalPages, requested)) : 1;
    return { articles: articles.slice((page - 1) * pageSize, page * pageSize), page, totalPages, total: articles.length };
}
