import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile, access } from 'node:fs/promises';
import { parseArticle, articleSummary, plainText } from '../src/lib/server/article-content.js';

const fixture = `---\ntitle: A small essay\ndate: '2026-10-30'\ndescription: A description\ntags: [music, data]\n---\n\nA paragraph with **bold text** and a [source](https://example.com).\n\n## A heading\n\n![A photograph](/writes/example/photo.png)\n\n## A heading\n\n\`\`\`js\nconst example = '<script>';\nconsole.log(example);\n\`\`\`\n`;

test('Markdown renders with stable section links, metadata, and code formatting', () => {
    const article = parseArticle(fixture, 'small-essay');
    assert.equal(article.href, '/writes/small-essay');
    assert.equal(article.date, '2026-10-30');
    assert.equal(article.title, 'A small essay');
    assert.deepEqual(article.categories, ['music', 'data']);
    assert.deepEqual(article.headings.map(h => h.id), ['a-heading', 'a-heading-2']);
    assert.match(article.html, /<strong>bold text<\/strong>/);
    assert.match(article.html, /class="language-js"/);
    assert.match(article.html, /&lt;script&gt;/);
    assert.match(article.html, /loading="lazy"/);
    assert.equal(articleSummary(article).html, undefined);
});

test('article HTML removes executable content and unsafe links while retaining prose', () => {
    const article = parseArticle(fixture + '\n<script>alert(1)</script><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">Unsafe link</a><iframe src="https://example.com"></iframe><p style="position:fixed">Still readable</p>', 'safe-essay');
    assert.doesNotMatch(article.html, /<script|<iframe|onerror=|href="javascript:|style=/);
    assert.match(article.html, /Still readable/);
    assert.match(article.html, /Unsafe link/);
});

test('invalid dates and unsafe slugs fail rather than producing broken pages', () => {
    assert.throws(() => parseArticle(fixture.replace('2026-10-30', '2026-02-31'), 'bad-date'), /valid/);
    assert.throws(() => parseArticle(fixture, '../outside'), /Invalid article slug/);
});

test('every migrated article renders with a complete body and existing local images', async () => {
    const directory = new URL('../src/content/writes/', import.meta.url);
    const files = (await readdir(directory)).filter(file => file.endsWith('.md'));
    assert.ok(files.length >= 10);
    const slugs = new Set(files.map(file => file.slice(0, -3)));
    let imageCount = 0;
    for (const file of files) {
        const source = await readFile(new URL(file, directory), 'utf8');
        const article = parseArticle(source, file.slice(0, -3));
        assert.ok(plainText(article.html).length > 400, file);
        assert.doesNotMatch(article.html, /<img[^>]+src="https:\/\/(?:medium\.com|cdn-images-1\.medium\.com|miro\.medium\.com)/);
        for (const match of article.html.matchAll(/<img[^>]+src="([^"]+)"/g)) {
            assert.match(match[1], /^\/writes\//);
            await access(new URL(`../static${match[1]}`, import.meta.url));
            imageCount++;
        }
        for (const match of article.html.matchAll(/href="\/writes\/([^"#/?]+)(?:#[^"]*)?"/g)) assert.ok(slugs.has(match[1]), `Missing linked article ${match[1]}`);
    }
    assert.ok(imageCount >= 40);
});
