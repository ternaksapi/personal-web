<script>
    import Header from '$lib/header.svelte';
    export let data;
    function dateLabel(date) { return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); }
</script>

<svelte:head>
    <title>Writes · Muhammad Yusuf Haikal</title>
    <meta name="description" content="Essays, questions, and things I keep thinking about. Writing by Muhammad Yusuf Haikal." />
    <link rel="canonical" href="https://www.kalkalkal.xyz/writes" />
</svelte:head>

<div class="writing-shell w-full max-w-md md:max-w-lg">
    <Header />
    <header class="writing-intro"><p class="eyebrow">NOTES & ESSAYS</p><h1 class="text-2xl font-bold">Writes</h1><p>Things I notice, questions I get stuck on, and the occasional rabbit hole.</p></header>
    <div class="article-list">
        {#each data.articles as article}
            <article>
                <a class="article-link" href={article.href}>
                    <div class="article-meta"><time datetime={article.date}>{dateLabel(article.date)}</time><span>{article.readTime}</span></div>
                    <div class="article-preview"><div><h2>{article.title}</h2><p>{article.description}</p><span class="read-link">Read the essay <span aria-hidden="true">↗</span></span></div>{#if article.image}<img src={article.image} alt="" loading="lazy" width="120" height="100" />{/if}</div>
                </a>
            </article>
        {/each}
    </div>
    {#if !data.total}<p class="empty">The first essay is on its way.</p>{/if}
    {#if data.totalPages > 1}
        <nav class="pagination" aria-label="Article pages">
            {#if data.page > 1}<a href={data.page === 2 ? '/writes' : `/writes?page=${data.page - 1}`} rel="prev">← Newer</a>{:else}<span></span>{/if}
            <span>{data.page} / {data.totalPages}</span>
            {#if data.page < data.totalPages}<a href={`/writes?page=${data.page + 1}`} rel="next">Older →</a>{:else}<span></span>{/if}
        </nav>
    {/if}
</div>

<style>
    .writing-shell { --writing-muted: #687168; --writing-line: #e2e5df; --writing-accent: #a34d33; }
    :global([data-theme='dark']) .writing-shell { --writing-muted: #a3aca5; --writing-line: #2c342f; --writing-accent: #e3a086; }
    .writing-intro { padding: 1.75rem 0 1rem; }
    .eyebrow { font: 10px/1.6 ui-monospace, monospace; letter-spacing: 1.5px; color: var(--writing-muted); }
    h1 { margin: .25rem 0; }
    .writing-intro > p:last-child { font-size: .875rem; line-height: 1.55; color: var(--writing-muted); }
    .article-list { border-top: 1px solid var(--writing-line); }
    article { border-bottom: 1px solid var(--writing-line); }
    .article-link { display: block; padding: 1.125rem 0; text-decoration: none; }
    .article-meta { display: flex; gap: 18px; font-size: 12px; color: var(--writing-muted); margin-bottom: .375rem; }
    .article-preview { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 1rem; }
    h2 { font-size: 1.125rem; font-weight: 600; line-height: 1.3; margin: 0 0 .375rem; overflow-wrap: anywhere; transition: color .2s; }
    .article-link:hover h2 { color: var(--writing-accent); }
    .article-preview p { font-size: .875rem; line-height: 1.55; color: var(--writing-muted); }
    .article-preview img { width: 84px; height: 76px; object-fit: cover; border: 1px solid var(--writing-line); border-radius: 3px; margin-top: 5px; }
    .read-link { display: inline-block; font-size: 13px; margin-top: .5rem; text-underline-offset: 4px; }
    .article-link:hover .read-link { text-decoration: underline; }
    .pagination { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; margin: 26px 0; font-size: 14px; }
    .pagination > :last-child { justify-self: end; }
    .pagination > span { color: var(--writing-muted); }
    .empty { margin: 35px 0; color: var(--writing-muted); }
    a:focus-visible { outline: 2px solid var(--writing-accent); outline-offset: 6px; }
    @media (max-width: 520px) { .article-preview { gap: .75rem; } .article-preview img { width: 60px; height: 60px; } }
    @media (prefers-reduced-motion: reduce) { h2 { transition: none; } }
</style>
