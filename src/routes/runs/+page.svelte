<script>
    import Header from '$lib/header.svelte';
    import ProgressChart from '$lib/runs/ProgressChart.svelte';
    import BestTimes from '$lib/runs/BestTimes.svelte';
    import AtlasMap from '$lib/runs/AtlasMap.svelte';
    import ChevronLeft from '@lucide/svelte/icons/chevron-left';
    import ChevronRight from '@lucide/svelte/icons/chevron-right';
    import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
    import Footprints from '@lucide/svelte/icons/footprints';
    import X from '@lucide/svelte/icons/x';
    import { tick } from 'svelte';
    import { filterRuns, summarize, movingPace, paceLabel, progressSeries } from '$lib/runs/atlas.js';
    import { routeArtwork } from '$lib/runs/geometry.js';

    export let data;
    let year = 'all';
    let selectedId = null;
    let archivePage = 0;
    let dialog;
    const PAGE_SIZE = 6;
    const decimal = new Intl.NumberFormat('en', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
    $: runs = data.atlas || [];
    $: filtered = filterRuns(runs, year);
    $: summary = summarize(filtered);
    $: averagePace = movingPace(filtered);
    $: series = progressSeries(runs, year);
    $: selected = runs.find(run => run.id === selectedId);
    $: totalPages = Math.ceil(filtered.length / PAGE_SIZE);
    $: if (archivePage >= totalPages) archivePage = Math.max(0, totalPages - 1);
    $: archive = filtered.slice(archivePage * PAGE_SIZE, (archivePage + 1) * PAGE_SIZE);
    $: period = year === 'all' ? 'All time' : String(year);

    function setYear(value) { year = value; archivePage = 0; }
    async function selectRun(id) {
        selectedId = id;
        await tick();
        if (!dialog.open) dialog.showModal();
    }
    function closeDetails() { selectedId = null; }
    function pageArchive(delta) { archivePage = Math.max(0, Math.min(totalPages - 1, archivePage + delta)); }
</script>

<svelte:head><title>Running | kalkalkal.xyz</title><meta name="description" content="My running progress in mileage, pace, and the occasional questionable run title." /></svelte:head>
<div class="running-atlas w-full max-w-md md:max-w-lg">
    <Header />
    <section class="runs-heading">
        <div>
            <p class="eyebrow">On foot, since {data.years?.[0] || new Date().getFullYear()}</p>
            <h1 class="text-2xl font-bold">Running</h1>
            <p class="intro">I like to run once in a while.</p>
        </div>
        <a class="archive-link" href="#run-journal">The journal <ArrowUpRight size={15}/></a>
    </section>
    {#if !runs.length}
        <p class="empty">No runs imported yet.</p>
    {:else}
        <div class="period-controls" role="group" aria-label="Filter runs by year">
            <button type="button" class:active={year === 'all'} aria-pressed={year === 'all'} on:click={() => setYear('all')}>All time</button>
            {#each data.years as value}<button type="button" class:active={year === value} aria-pressed={year === value} on:click={() => setYear(value)}>{value}</button>{/each}
        </div>
        <div class="totals" aria-live="polite">
            <div><strong>{decimal.format(summary.distance)}<span> km</span></strong><small>Distance</small></div>
            <div><strong>{summary.count}</strong><small>Runs</small></div>
            <div><strong>{paceLabel(averagePace)}<span> /km</span></strong><small>Moving pace</small></div>
            <p>{period}</p>
        </div>
        <ProgressChart {series} {period} importedAt={data.importedAt}/>
        <BestTimes runs={filtered} {period} on:select={event => selectRun(event.detail)}/>
        <section id="run-journal" class="route-collection" aria-label="Run journal">
            <div class="section-heading"><h2>The run journal</h2><span class="muted">{summary.count} {summary.count === 1 ? 'entry' : 'entries'}</span></div>
            {#if archive.length}
                <div class="route-grid">
                    {#each archive as run (run.id)}
                        <button class="route-print" type="button" aria-haspopup="dialog" aria-label={`View ${run.name}, ${run.shortDate}, ${run.distance} kilometers`} on:click={() => selectRun(run.id)}>
                            <span class="print-date">{run.shortDate}</span>
                            <div class="print-art">{#if run.segments.length}<svg class="route-glyph" viewBox="0 0 240 120" aria-hidden="true"><path d={routeArtwork(run.segments)}/></svg>{:else}<div class="missing-art"><Footprints size={24} aria-hidden="true"/><span>No GPS recorded</span></div>{/if}</div>
                            <span class="print-title">{run.name}</span>
                            <span class="print-meta">{run.distance} km <span>{run.pace} /km</span></span>
                        </button>
                    {/each}
                </div>
                {#if totalPages > 1}
                    <div class="archive-pagination"><span class="muted">{archivePage * PAGE_SIZE + 1}–{Math.min(filtered.length, (archivePage + 1) * PAGE_SIZE)} of {filtered.length}</span><div><button class="icon-button" type="button" aria-label="Previous runs" title="Previous runs" disabled={archivePage === 0} on:click={() => pageArchive(-1)}><ChevronLeft size={18}/></button><span>{archivePage + 1} / {totalPages}</span><button class="icon-button" type="button" aria-label="Next runs" title="Next runs" disabled={archivePage === totalPages - 1} on:click={() => pageArchive(1)}><ChevronRight size={18}/></button></div></div>
                {/if}
            {:else}<p class="empty">No runs in {period}.</p>{/if}
        </section>
    {/if}

    <dialog class="run-dialog" bind:this={dialog} aria-labelledby="run-detail-title" on:close={closeDetails}>
        {#if selected}
            <div class="detail-top"><p class="eyebrow">{selected.date}</p><button type="button" class="icon-button" aria-label="Close run details" title="Close run details" on:click={() => dialog.close()}><X size={18}/></button></div>
            <h2 id="run-detail-title">{selected.name}</h2>
            <dl class="run-metrics">
                <div><dt>Distance</dt><dd>{selected.distance}<span> km</span></dd></div>
                <div><dt>{selected.timeBasis === 'elapsed' ? 'Elapsed time' : 'Moving time'}</dt><dd>{selected.time}</dd></div>
                <div><dt>Avg. pace</dt><dd>{selected.pace}<span> /km</span></dd></div>
                <div><dt>Elevation gain</dt><dd>{selected.elevation}<span> m</span></dd></div>
            </dl>
            {#if selected.segments.length}
                <div class="detail-map"><AtlasMap runs={[selected]} selectedId={selected.id}/></div>
            {:else}<p class="muted">No GPS route recorded for this run.</p>{/if}
        {/if}
    </dialog>
</div>

<style>
    .running-atlas {
        --atlas-paper: #fff;
        --atlas-ink: #191b1a;
        --atlas-muted: #656c68;
        --atlas-line: #dce0dc;
        --atlas-soft: #f1f4f1;
        --atlas-orange: #d34c1d;
        --atlas-green: #267b5d;
        color: var(--atlas-ink);
    }

    :global([data-theme="dark"]) .running-atlas {
        --atlas-paper: #090b0a;
        --atlas-ink: #f1f3ef;
        --atlas-muted: #a5afa7;
        --atlas-line: #303831;
        --atlas-soft: #171e19;
        --atlas-orange: #f67b42;
        --atlas-green: #7abc9c;
    }

    .running-atlas :global(h2) {
        color: var(--atlas-ink);
        font-size: 1.125rem;
        font-weight: 600;
        line-height: 1.375rem;
    }

    .runs-heading, .section-heading, .archive-pagination, .detail-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.5rem;
    }

    .runs-heading {
        margin: 1.75rem 0 1rem;
        flex-wrap: wrap;
    }

    .eyebrow, .section-heading > span, .archive-pagination, dt {
        font-size: 0.75rem;
    }

    .eyebrow, .intro, .archive-link, .muted, .empty, .totals p {
        color: var(--atlas-muted) !important;
    }

    .intro { margin-top: 0.25rem; }
    .archive-link { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
    .archive-link:hover { text-decoration: underline; }

    .period-controls {
        display: flex;
        flex-wrap: wrap;
        gap: 2px;
        border-bottom: 1px solid var(--atlas-line);
        padding-bottom: 0.5rem;
    }

    .period-controls button {
        font-family: inherit;
        font-size: 0.8125rem;
        padding: 0.25rem 0.625rem;
        border-radius: 3px;
        color: var(--atlas-muted);
    }

    .period-controls button:hover { background: var(--atlas-soft); }
    .period-controls button.active { color: var(--atlas-paper) !important; background: var(--atlas-ink); }

    .totals {
        display: flex;
        align-items: center;
        gap: 2rem;
        padding: 1rem 0;
    }

    .totals strong, dd {
        display: block;
        font-size: 1.125rem;
        font-weight: 400;
        line-height: 1.25;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
    }

    .totals strong span, dd span, .totals small, dt {
        font-size: 0.75rem;
        color: var(--atlas-muted);
    }

    .totals strong span, dd span { margin-left: 0.1875rem; }
    .totals small { display: block; }
    .totals p { font-size: 0.75rem; margin-left: auto; }

    .route-collection { padding-top: 1.25rem; scroll-margin-top: 1rem; }
    .section-heading { margin-bottom: 0.75rem; }
    .route-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.625rem; }
    .route-print {
        display: grid;
        grid-template-rows: auto auto 1fr auto;
        gap: 0.375rem;
        min-width: 0;
        padding: 0.625rem;
        text-align: left;
        border: 1px solid var(--atlas-line);
        border-radius: 4px;
        background: var(--atlas-paper);
    }

    .route-print:hover { background: var(--atlas-soft); border-color: var(--atlas-muted); }
    .print-date, .missing-art { color: var(--atlas-muted); font-size: 0.75rem; }
    .print-art { display: grid; place-items: center; height: 4.25rem; }
    .route-glyph { width: 100%; height: 100%; min-height: 0; }
    .route-glyph path {
        fill: none;
        stroke: var(--atlas-orange);
        stroke-width: 1.5px;
        vector-effect: non-scaling-stroke;
        stroke-linejoin: round;
        stroke-linecap: round;
    }
    .missing-art { display: grid; justify-items: center; gap: 4px; }
    .print-title { font-size: 0.875rem; line-height: 1.25; overflow-wrap: anywhere; }
    .print-meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 6px; font-size: 0.75rem; }
    .print-meta > span { color: var(--atlas-muted); }
    .archive-pagination { margin-top: 1rem; }
    .archive-pagination > div { display: flex; align-items: center; gap: 0.625rem; }
    .icon-button {
        width: 32px;
        height: 32px;
        display: inline-grid;
        place-items: center;
        border: 1px solid var(--atlas-line);
        border-radius: 4px;
        background: var(--atlas-paper);
        flex: 0 0 auto;
    }
    .icon-button:hover { background: var(--atlas-soft); }
    .icon-button:disabled { opacity: 0.3; }
    .empty { padding: 1.5rem 0; }

    .run-dialog {
        width: min(34rem, calc(100% - 2rem));
        max-height: calc(100dvh - 3rem);
        padding: 1rem;
        border: 1px solid var(--atlas-line);
        border-radius: 6px;
        color: var(--atlas-ink);
        background: var(--atlas-paper);
        overscroll-behavior: contain;
    }
    .run-dialog::backdrop { background: #0009; }
    :global(body:has(.run-dialog[open])) { overflow: hidden; }
    .run-dialog h2 { margin: 0.5rem 0 1rem; overflow-wrap: anywhere; }
    .run-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.75rem; margin-bottom: 1rem; }
    dd { font-size: 1rem; }
    .detail-map :global(.atlas-map) { height: 250px; }

    @media (max-width: 510px) {
        .period-controls { justify-content: space-between; gap: 0; }
        .period-controls button { padding-inline: 0.375rem; }
        .totals { justify-content: space-between; gap: 0.5rem; }
        .totals p { display: none; }
        .route-grid, .run-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .route-print { padding: 0.5rem; }
    }

    @media (pointer: coarse) {
        .period-controls button { min-height: 40px; }
        .icon-button { width: 40px; height: 40px; }
    }
</style>
