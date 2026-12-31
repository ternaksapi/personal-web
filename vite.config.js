import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { parseArticle, articleSummary } from './src/lib/server/article-content.js';

// Compile Markdown once so the live index can paginate without loading the
// Markdown parser and sanitizer in the serverless function.
const essays = {
	name: 'compile-essays',
	async load(id) {
		const [file, query] = id.split('?');
		if (query !== 'essay' || !file.endsWith('.md')) return;
		const article = parseArticle(await readFile(file, 'utf8'), basename(file, '.md'));
		const compiled = { summary: articleSummary(article), html: article.html, headings: article.headings };
		return `export default ${JSON.stringify(compiled)};`;
	}
};

export default defineConfig({
	plugins: [essays, sveltekit()],
	server: {
		allowedHosts: ['preview.kalkalkal.xyz']
	},
	ssr: { noExternal: ['@lucide/svelte'] }
});
