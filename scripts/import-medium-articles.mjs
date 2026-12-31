import { mkdir, writeFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { XMLParser } from 'fast-xml-parser';
import TurndownService from 'turndown';
import matter from 'gray-matter';
import { plainText, sanitizeArticle } from '../src/lib/server/article-content.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const destination = path.join(root, 'src/content/writes');
const feedUrl = 'https://medium.com/feed/@yusufhaikall';
const response = await fetch(feedUrl);
if (!response.ok) throw new Error(`Medium feed returned ${response.status}`);
const parser = new XMLParser({ parseTagValue: false, isArray: name => name === 'item' || name === 'category' });
const items = parser.parse(await response.text())?.rss?.channel?.item;
if (!Array.isArray(items) || !items.length) throw new Error('The feed did not contain articles');

function slugFor(item) {
    return new URL(item.link).pathname.split('/').pop().replace(/-[a-f\d]{12}$/, '').replace(/[^a-z0-9-]/gi, '').toLowerCase();
}
const internalLinks = new Map(items.map(item => [new URL(item.link).pathname, `/writes/${slugFor(item)}`]));
const converter = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-' });
converter.keep(['figure', 'figcaption', 'table']);
converter.addRule('preserveCodeLines', {
    filter: 'pre',
    replacement: (_, node) => {
        function text(child) { return child.nodeName === 'BR' ? '\n' : child.nodeType === 3 ? child.nodeValue : Array.from(child.childNodes).map(text).join(''); }
        const code = text(node).replace(/\n$/, '');
        const fence = '`'.repeat(Math.max(3, ...Array.from(code.matchAll(/`+/g), match => match[0].length + 1)));
        const language = node.firstChild?.className?.match(/language-([\w+-]+)/)?.[1] || '';
        return `\n\n${fence}${language}\n${code}\n${fence}\n\n`;
    }
});

await mkdir(destination, { recursive: true });
const imported = [];
for (const item of items) {
    const slug = slugFor(item);
    const output = path.join(destination, `${slug}.md`);
    try { await access(output); console.log(`Keeping existing article: ${slug}`); continue; } catch (error) { if (error.code !== 'ENOENT') throw error; }
    let html = item['content:encoded'] || '';
    if (!html || /Continue reading on Medium/.test(plainText(html)) && html.length < 1500) throw new Error(`Full content is unavailable for ${slug}`);
    let title = item.title;
    const firstHeading = html.match(/^\s*<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/i);
    if (firstHeading) {
        const heading = plainText(firstHeading[1]);
        if (heading === title || title.endsWith('…') && heading.startsWith(title.slice(0, -1))) {
            title = heading; html = html.slice(firstHeading[0].length);
        }
    }
    // RSS tracking pixels are not article illustrations.
    html = html.replace(/<img\b[^>]*src=["']https:\/\/medium\.com\/[^"']*["'][^>]*\/?\s*>/gi, '');
    const imageUrls = [...new Set(Array.from(html.matchAll(/<img\b[^>]*src=["']([^"']+)["']/gi), match => match[1]))];
    let cover = '';
    for (const url of imageUrls) {
        const parsed = new URL(url);
        if (parsed.protocol !== 'https:' || !['cdn-images-1.medium.com', 'miro.medium.com'].includes(parsed.hostname)) throw new Error(`Unexpected article image host: ${parsed.hostname}`);
        const imageResponse = await fetch(url);
        if (!imageResponse.ok) throw new Error(`Image request failed (${imageResponse.status}) for ${slug}`);
        const type = imageResponse.headers.get('content-type')?.split(';')[0];
        const extension = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' }[type];
        if (!extension) throw new Error(`Unexpected image type: ${type}`);
        const filename = `${createHash('sha256').update(url).digest('hex').slice(0, 16)}.${extension}`;
        const directory = path.join(root, 'static/writes', slug);
        await mkdir(directory, { recursive: true });
        await writeFile(path.join(directory, filename), Buffer.from(await imageResponse.arrayBuffer()));
        const local = `/writes/${slug}/${filename}`;
        html = html.split(url).join(local);
        cover ||= local;
    }
    html = html.replace(/href=["'](https:\/\/medium\.com\/[^"']+)["']/g, (match, url) => {
        const local = internalLinks.get(new URL(url.replace(/&amp;/g, '&')).pathname);
        return local ? `href="${local}"` : match;
    });
    // Medium commonly starts article sections at h3. The page owns h1, so
    // normalize those sections to h2 while retaining their relative hierarchy.
    if (!/<h2\b/i.test(html)) html = html.replace(/<(\/?)h([3-6])\b/g, (_, slash, level) => `<${slash}h${Number(level) - 1}`);
    const clean = sanitizeArticle(html);
    const paragraphs = [...clean.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(match => plainText(match[1]));
    const firstParagraph = paragraphs.find(paragraph => paragraph.length > 100) || paragraphs[0] || plainText(clean);
    const metadata = {
        title, date: new Date(item.pubDate).toISOString().slice(0, 10),
        description: firstParagraph.slice(0, 190) + (firstParagraph.length > 190 ? '…' : ''),
        ...(cover ? { image: cover } : {}),
        tags: Array.isArray(item.category) ? item.category : item.category ? [item.category] : []
    };
    await writeFile(output, matter.stringify(converter.turndown(clean).trim() + '\n', metadata), 'utf8');
    imported.push({ slug, title, images: imageUrls.length });
    console.log(`Imported ${slug} (${imageUrls.length} local images)`);
}
console.log(`Done: ${imported.length} new articles. Existing files are never overwritten.`);
