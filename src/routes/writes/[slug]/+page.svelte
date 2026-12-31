<script>
    import Header from '$lib/header.svelte';
    import { onMount } from 'svelte';
    export let data;
    let readingBody;
    let progress = 0;
    $: article = data.article;
    $: date = new Date(`${article.date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    $: canonical = `https://www.kalkalkal.xyz/writes/${article.slug}`;
    onMount(() => {
        function update() {
            if (!readingBody) return;
            const rect = readingBody.getBoundingClientRect();
            progress = Math.max(0, Math.min(100, -rect.top / Math.max(1, rect.height - window.innerHeight) * 100));
        }
        update();
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
    });
</script>

<svelte:head>
    <title>{article.title} · Haikal</title>
    <meta name="description" content={article.description} />
    <meta name="author" content={article.author} />
    <link rel="canonical" href={canonical} />
    <meta property="og:type" content="article" />
    <meta property="og:title" content={article.title} />
    <meta property="og:description" content={article.description} />
    <meta property="og:url" content={canonical} />
    <meta property="article:published_time" content={`${article.date}T00:00:00Z`} />
    {#if article.image}<meta property="og:image" content={new URL(article.image, 'https://www.kalkalkal.xyz').href} />{/if}
</svelte:head>

<div class="reading-progress" style={`width:${progress}%`} aria-hidden="true"></div>
<div class="essay-shell w-full max-w-md md:max-w-lg">
    <Header />
    <article>
        <header class="essay-header">
            <a class="back-link" href="/writes">← All writing</a>
            <div class="essay-meta"><time datetime={article.date}>{date}</time><span aria-hidden="true">·</span><span>{article.readTime}</span></div>
            <h1 class="text-2xl font-bold">{article.title}</h1>
            {#if article.subtitle}<p class="subtitle">{article.subtitle}</p>{/if}
            <p class="byline">By {article.author}</p>
        </header>
        {#if article.headings.length > 3}
            <details class="contents"><summary>In this essay <span>{article.headings.length} sections</span></summary><nav aria-label="Table of contents">{#each article.headings as heading}<a href={`#${heading.id}`} class:subheading={heading.level > 2}>{heading.text}</a>{/each}</nav></details>
        {/if}
        <div class="article-body" bind:this={readingBody}>{@html article.html}</div>
        <footer class="essay-end"><span class="end-mark" aria-hidden="true">✳</span><p>Thanks for reading.</p><a href="mailto:yusufhaikaln7@gmail.com">Have a thought? Write to me ↗</a></footer>
    </article>
    <nav class="adjacent-articles" aria-label="More writing">
        {#if data.newer}<a href={data.newer.href}><span>← NEWER ESSAY</span><p>{data.newer.title}</p></a>{:else}<div></div>{/if}
        {#if data.older}<a href={data.older.href}><span>OLDER ESSAY →</span><p>{data.older.title}</p></a>{/if}
    </nav>
</div>

<style>
    .essay-shell { --essay-ink: #272d29; --essay-muted: #687168; --essay-line: #e0e4de; --essay-soft: #f4f5f0; --essay-accent: #9b4931; }
    :global([data-theme='dark']) .essay-shell { --essay-ink: #dde2da; --essay-muted: #a3aca5; --essay-line: #2c342f; --essay-soft: #171e1a; --essay-accent: #e3a086; }
    .reading-progress { position: fixed; z-index: 30; top: 0; left: 0; height: 2px; background: #b66c4f; pointer-events: none; }
    .essay-header { padding: 1.75rem 0 1.25rem; }
    .back-link { display: inline-block; color: var(--essay-muted); font-size: 14px; margin-bottom: 1.25rem; }
    .essay-meta { display: flex; align-items: center; gap: 12px; font-size: 13px; color: var(--essay-muted); margin-bottom: .5rem; }
    h1 { margin: 0 0 .625rem; overflow-wrap: break-word; }
    .subtitle { font-size: 1rem; line-height: 1.45; color: var(--essay-muted); margin-bottom: .75rem; }
    .byline { font-size: 14px; color: var(--essay-muted); }
    .contents { border-block: 1px solid var(--essay-line); padding: .75rem 0; margin: 0 0 1.25rem; font-size: .875rem; }
    .contents summary { cursor: pointer; }
    .contents summary span { float: right; color: var(--essay-muted); font-size: 12px; }
    .contents nav { display: grid; gap: 10px; padding: 20px 0 5px; }
    .contents a { color: var(--essay-muted); line-height: 1.5; }
    .contents a:hover { color: var(--essay-accent); }
    .contents .subheading { padding-left: 16px; }
    .article-body { color: var(--essay-ink); font-size: 1rem; line-height: 1.75; overflow-wrap: break-word; }
    .article-body :global(p), .article-body :global(li), .article-body :global(a), .article-body :global(blockquote), .article-body :global(figcaption), .article-body :global(strong), .article-body :global(em), .article-body :global(td), .article-body :global(th) { font-family: Georgia, 'Times New Roman', serif; color: inherit; }
    .article-body :global(p) { margin: 0 0 1.2em; }
    .article-body :global(strong), .article-body :global(b) { font-weight: 700; }
    .article-body :global(em), .article-body :global(i) { font-style: italic; }
    .article-body :global(a) { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; color: var(--essay-accent); }
    .article-body :global(h2), .article-body :global(h3), .article-body :global(h4), .article-body :global(h5) { color: var(--essay-ink); line-height: 1.3; margin: 1.8em 0 .7em; scroll-margin-top: 35px; }
    .article-body :global(h2) { font-size: 1.375rem; }
    .article-body :global(h3) { font-size: 1.25rem; }
    .article-body :global(h4) { font-size: 1.125rem; }
    .article-body :global(figure) { margin: 2em 0; }
    .article-body :global(img) { display: block; max-width: 100%; height: auto; margin: 1.8em auto; border-radius: 3px; }
    .article-body :global(figure img) { margin-bottom: 12px; }
    .article-body :global(figcaption) { font-size: 13px; line-height: 1.6; text-align: center; color: var(--essay-muted); }
    .article-body :global(blockquote) { border-left: 2px solid var(--essay-accent); margin: 1.8em 0; padding: .15em 0 .15em 1.3em; font-style: italic; color: var(--essay-muted); }
    .article-body :global(blockquote p:last-child) { margin-bottom: 0; }
    .article-body :global(ul), .article-body :global(ol) { margin: 1.3em 0 1.6em; padding-left: 1.5em; }
    .article-body :global(ul) { list-style: disc; }
    .article-body :global(ol) { list-style: decimal; }
    .article-body :global(li) { margin: .5em 0; }
    .article-body :global(pre) { overflow-x: auto; max-width: 100%; white-space: pre; background: var(--essay-soft); border: 1px solid var(--essay-line); border-radius: 5px; padding: 20px; margin: 1.8em 0; line-height: 1.65; overflow-wrap: normal; tab-size: 2; }
    .article-body :global(code) { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: .79em; background: var(--essay-soft); padding: .15em .3em; border-radius: 3px; }
    .article-body :global(pre code) { background: transparent; padding: 0; font-size: 13px; }
    .article-body :global(table) { display: block; overflow-x: auto; width: 100%; border-collapse: collapse; margin: 1.8em 0; font-size: 15px; }
    .article-body :global(th), .article-body :global(td) { border: 1px solid var(--essay-line); padding: 10px 14px; text-align: left; }
    .article-body :global(th) { font-weight: bold; background: var(--essay-soft); }
    .article-body :global(hr) { border: 0; border-top: 1px solid var(--essay-line); margin: 2.5em 0; }
    .essay-end { text-align: center; margin: 2rem 0; color: var(--essay-muted); }
    .end-mark { display: inline-block; margin-bottom: 18px; font-size: 28px; color: var(--essay-accent); }
    .essay-end p { font-size: 1rem; margin-bottom: .5rem; }
    .essay-end a { font-size: 14px; text-decoration: underline; text-underline-offset: 4px; }
    .adjacent-articles { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; border-top: 1px solid var(--essay-line); padding: 25px 0; }
    .adjacent-articles span { font: 9px/1.6 ui-monospace, monospace; letter-spacing: 1px; color: var(--essay-muted); }
    .adjacent-articles p { font-size: 1rem; line-height: 1.4; margin-top: .25rem; }
    .adjacent-articles a:hover p { color: var(--essay-accent); }
    a:focus-visible, summary:focus-visible { outline: 2px solid var(--essay-accent); outline-offset: 5px; }
    @media (max-width: 520px) { .article-body :global(pre) { padding: 14px; } .adjacent-articles { grid-template-columns: 1fr; gap: 24px; } .adjacent-articles > div:empty { display: none; } }
    @media print { .reading-progress, .essay-shell > :global(.site-header), .back-link, .contents, .essay-end, .adjacent-articles { display: none; } .essay-header { padding-top: 0; } .article-body { font-size: 11pt; color: #000; } .article-body :global(img) { max-height: 80vh; object-fit: contain; } }
</style>
