import matter from 'gray-matter';
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

export function plainText(html = '') {
    return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {}, disallowedTagsMode: 'discard' })
        .replace(/&#(x[\da-f]+|\d+);/gi, (_, value) => {
            const code = value[0].toLowerCase() === 'x' ? parseInt(value.slice(1), 16) : Number(value);
            return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
        })
        .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'")
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ').trim();
}

export function sanitizeArticle(html) {
    return sanitizeHtml(html, {
        allowedTags: ['p', 'br', 'hr', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 's', 'del', 'a', 'img', 'figure', 'figcaption', 'pre', 'code', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'sup', 'sub', 'details', 'summary'],
        allowedAttributes: {
            a: ['href', 'title'], img: ['src', 'alt', 'title', 'width', 'height', 'loading', 'decoding'],
            code: ['class'], th: ['colspan', 'rowspan'], td: ['colspan', 'rowspan'], ol: ['start']
        },
        allowedClasses: { code: [/^language-[a-z0-9+-]+$/i] },
        allowedSchemes: ['https', 'http', 'mailto'],
        allowedSchemesByTag: { img: ['https', 'http'] },
        allowProtocolRelative: false,
        transformTags: {
            h1: 'h2',
            img: (tagName, attributes) => ({ tagName, attribs: { ...attributes, alt: attributes.alt || '', loading: 'lazy', decoding: 'async' } })
        }
    });
}

export function parseArticle(source, slug) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`Invalid article slug: ${slug}`);
    const { data, content } = matter(source);
    const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date || '');
    if (!data.title || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
        throw new Error(`Article ${slug} needs a title and a valid YYYY-MM-DD date`);
    }
    let html = sanitizeArticle(marked.parse(content, { gfm: true }));
    const headings = [];
    const identifiers = new Map();
    html = html.replace(/<h([2-4])>([\s\S]*?)<\/h\1>/g, (_, level, body) => {
        const text = plainText(body);
        const base = text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
        const count = (identifiers.get(base) || 0) + 1;
        identifiers.set(base, count);
        const id = count > 1 ? `${base}-${count}` : base;
        headings.push({ id, text, level: Number(level) });
        return `<h${level} id="${id}">${body}</h${level}>`;
    });
    const text = plainText(html.replace(/<\/(?:p|h[2-6]|li|pre|blockquote)>/g, '</p> '));
    const description = String(data.description || text.slice(0, 190) + (text.length > 190 ? '…' : ''));
    return {
        slug, title: String(data.title), date,
        subtitle: String(data.subtitle || ''), description,
        author: String(data.author || 'Muhammad Yusuf Haikal'),
        categories: Array.isArray(data.tags) ? data.tags.map(String) : [],
        image: typeof data.image === 'string' ? data.image : '',
        readTime: `${Math.max(1, Math.ceil(text.split(/\s+/).filter(Boolean).length / 200))} min read`,
        href: `/writes/${slug}`, html, headings
    };
}

export function articleSummary(article) {
    const { html, headings, ...summary } = article;
    return summary;
}
