<script>
    import { createEventDispatcher } from 'svelte';
    import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
    import { bestEfforts, effortTime } from './best-efforts.js';
    import { paceLabel } from './atlas.js';
    export let runs = [];
    export let period = 'All time';
    const dispatch = createEventDispatcher();
    $: records = bestEfforts(runs);
</script>

<section class="best-times" aria-label="Best running times">
    <div class="records-heading"><h2>Best times</h2><span>{period}</span></div>
    <p class="records-note">GPS estimates. Elapsed time, including stops.</p>
    <div class="records-grid">
        {#each records as record (record.meters)}
            <div class="distance-record" data-distance={record.label}>
                <h3>{record.label}</h3>
                <strong>{effortTime(record.seconds)}</strong>
                <span class="record-pace">{record.seconds === null ? '--' : paceLabel(record.seconds / record.meters * 1000)} <small>/km</small></span>
                {#if record.run}
                    <button type="button" class="record-source" aria-haspopup="dialog" aria-label={`View ${record.label} best effort, ${record.run.shortDate}`} title={record.run.name} on:click={() => dispatch('select', record.run.id)}>{record.run.shortDate}<ArrowUpRight size={14}/></button>
                {:else}<span class="record-empty">No recorded effort</span>{/if}
            </div>
        {/each}
    </div>
</section>

<style>
    .best-times { padding: 1rem 0; border-bottom: 1px solid var(--atlas-line); }
    .records-heading { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    .records-heading > span { color: var(--atlas-muted); font-size: 0.75rem; }
    .records-note { font-size: 0.75rem; color: var(--atlas-muted) !important; margin: 4px 0 12px; }
    .records-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.75rem; }
    .distance-record { min-width: 0; }
    h3 { font-size: 0.875rem; font-weight: 400; color: var(--atlas-orange); margin: 0 0 4px; }
    strong { display: block; font-size: 1.125rem; line-height: 1.25; font-weight: 400; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .record-pace { display: block; font-size: 0.8125rem; margin-top: 2px; font-variant-numeric: tabular-nums; }
    small, .record-source, .record-empty { font-size: 0.75rem; color: var(--atlas-muted); }
    .record-source, .record-empty { display: flex; align-items: center; gap: 4px; min-height: 30px; max-width: 100%; text-align: left; }
    .record-source :global(svg) { flex-shrink: 0; }
    .record-source:hover { color: var(--atlas-ink); text-decoration: underline; }
    .record-source:focus-visible { outline: 2px solid var(--atlas-orange); outline-offset: 3px; }
    @media (max-width: 510px) {
        .records-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (pointer: coarse) {
        .record-source { min-height: 44px; }
    }
</style>
