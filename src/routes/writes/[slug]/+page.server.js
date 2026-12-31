import { error } from '@sveltejs/kit';
import { getArticle, getArticles, getAdjacentArticles } from '$lib/server/articles.js';

export const prerender = true;
export function entries() { return getArticles().map(article => ({ slug: article.slug })); }
export function load({ params }) {
    const article = getArticle(params.slug);
    if (!article) error(404, 'This essay could not be found.');
    return { article, ...getAdjacentArticles(params.slug) };
}
