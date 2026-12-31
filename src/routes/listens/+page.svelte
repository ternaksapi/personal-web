<script>
    import Header from "$lib/header.svelte";

    export let data;

    $: stats = data.stats || null;
    $: albumWalls = data.albumWalls || {};
    $: albumIndex = data.albumIndex || {};
    const hydrateWall = (entries, index) => Array.isArray(entries)
        ? entries.map((entry) => ({ ...index[entry.albumId], ...entry }))
        : [];
    $: currentMonthAlbums = hydrateWall(albumWalls.currentMonth, albumIndex);
    $: yearToDateAlbums = hydrateWall(albumWalls.yearToDate, albumIndex);
    let wallMode = 'yearToDate';
    let activeId = null;
    let wallOptions = [];
    let activeWall = null;
    let albums = [];
    let hasPinnedSelection = false;

    $: wallOptions = [
        {
            key: 'currentMonth',
            label: stats?.periodLabel || 'This month',
            albums: currentMonthAlbums,
            stats
        },
        {
            key: 'yearToDate',
            label: stats?.year?.periodLabel || 'Year to date',
            albums: yearToDateAlbums,
            stats: stats?.year || null
        }
    ].filter((option) => option.albums.length > 0);
    $: if (wallOptions.length > 0 && !wallOptions.some((option) => option.key === wallMode)) {
        wallMode = wallOptions[0].key;
    }
    $: activeWall = wallOptions.find((option) => option.key === wallMode) || wallOptions[0] || null;
    $: albums = activeWall?.albums || [];
    $: if (albums.length > 0 && !albums.some((album) => album.albumId === activeId)) {
        activeId = albums[0].albumId;
    }
    $: activeAlbum = albums.find((album) => album.albumId === activeId) || albums[0] || null;

    function selectAlbum(album, pinned = false) {
        activeId = album.albumId;

        if (pinned) {
            hasPinnedSelection = true;
        }
    }

    function setWallMode(key) {
        wallMode = key;
        hasPinnedSelection = false;
    }

    function artistsFor(album) {
        return album.artists?.join(', ') || 'Unknown artist';
    }

    function formattedDate(value) {
        if (!value) return '';

        return new Date(value).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            timeZone: 'Asia/Jakarta'
        });
    }

    function formatNumber(value) {
        return new Intl.NumberFormat('en-US').format(value || 0);
    }

    function albumHref(album) {
        return album.spotifyUrl || album.lastfmUrl || '#';
    }

    function albumLinkLabel(album) {
        return album.spotifyUrl ? 'Open on Spotify' : 'Open on Last.fm';
    }

    function barHeight(month) {
        return `${0.45 + (month?.intensity || 0) * 3.4}rem`;
    }

    function wallDescription(wall) {
        const shown = wall.albums.length;
        const total = wall.stats?.albums || shown;
        return shown < total
            ? `Top ${formatNumber(shown)} of ${formatNumber(total)} albums by plays`
            : `${formatNumber(shown)} albums by plays`;
    }
</script>

<svelte:head>
    <title>listens</title>
</svelte:head>

<div class="listens-shell w-full max-w-md md:max-w-lg">
    <Header />

    <section class="listens-header">
        <h1 class="text-2xl font-bold">Listens</h1>
        <form method="GET" class="year-picker">
            <label for="listening-year" class="sr-only">Listening year</label>
            <select id="listening-year" name="year">
                {#each data.years as year}<option value={year} selected={year === data.selectedYear}>{year}</option>{/each}
            </select>
            <button type="submit">View year</button>
        </form>
    </section>

    {#if !data.spotifyArchive && data.generatedAt}
        <p class="snapshot-date" class:paused={data.stale && !data.manualImport}>
            {#if data.manualImport}
                Last.fm export · Through {formattedDate(data.generatedAt)}
            {:else}
                {data.stale ? 'Updates paused · Last sync' : 'Last synced'} {formattedDate(data.generatedAt)}
            {/if}
        </p>
    {/if}

    {#if stats?.year?.scrobbles}
        <section class="year-panel" aria-label="Selected year listening rhythm">
            <h2>{formatNumber(stats.year.scrobbles)} listens in {data.selectedYear}</h2>
            <p>{formatNumber(stats.year.tracks)} tracks · {formatNumber(stats.year.artists)} artists · {formatNumber(stats.year.albums)} albums</p>
            {#if stats.year.topArtist}
                <p>Most played · {stats.year.topArtist.artistName} ({formatNumber(stats.year.topArtist.scrobbles)})</p>
            {/if}

            <div class="month-bars" aria-label="Monthly listens for the selected year">
                {#each stats.year.months as month}
                    <div class="month-bar" title={`${month.label}: ${formatNumber(month.scrobbles)} listens`}>
                        <span class="bar-track">
                            <span class="bar-fill" style={`height: ${barHeight(month)};`}></span>
                        </span>
                        <span>{month.label}</span>
                    </div>
                {/each}
            </div>
        </section>
    {/if}

    {#if stats?.scrobbles && !data.spotifyArchive}
        <section class="listening-ledger" aria-label="Listening stats">
            <h3>{stats.periodLabel}</h3>
            <p>{formatNumber(stats.scrobbles)} listens · {formatNumber(stats.tracks)} tracks · {formatNumber(stats.artists)} artists · {formatNumber(stats.albums)} albums</p>
        </section>
    {/if}

    {#if wallOptions.length > 0}
        <section class="wall-toolbar" aria-label="Album wall controls">
            <h2>Album wall</h2>
            {#if wallOptions.length > 1}
                <div class="wall-toggle" role="group" aria-label="Album wall period">
                    {#each wallOptions as option}
                        <button
                            type="button"
                            class:active-wall={option.key === wallMode}
                            aria-pressed={option.key === wallMode}
                            on:click={() => setWallMode(option.key)}
                        >
                            {option.label}
                        </button>
                    {/each}
                </div>
            {/if}
            <p>{wallDescription(activeWall)}</p>
        </section>
    {/if}

    {#if albums.length > 0}
        <section class="listens-board" aria-label={`${activeWall?.label || 'Listening'} album collage`}>
            <aside class="selected-album" aria-live="polite">
                {#if activeAlbum}
                    <div class="album-summary">
                        <h3>{activeAlbum.albumName}</h3>
                        <p>{artistsFor(activeAlbum)}</p>
                        <p>{formatNumber(activeAlbum.lastfmScrobbles)} listens</p>
                        <a href={albumHref(activeAlbum)} target="_blank" rel="noopener noreferrer">
                            {albumLinkLabel(activeAlbum)} ↗
                        </a>
                    </div>
                    {#if activeAlbum.lastfmTopTracks?.length}
                        <div class="selected-track-list">
                            {#each activeAlbum.lastfmTopTracks as track}
                                <div>
                                    <span>{track.trackName}</span>
                                    <span>{track.scrobbles}</span>
                                </div>
                            {/each}
                        </div>
                    {/if}
                {/if}
            </aside>

            <div class="album-wall" class:pinned-selection={hasPinnedSelection}>
                {#each albums as album (album.albumId)}
                    <figure
                        class:active-tile={album.albumId === activeId}
                        on:mouseenter={() => selectAlbum(album)}
                        on:focusin={() => selectAlbum(album)}
                    >
                        <button
                            class="album-tile"
                            type="button"
                            aria-label={`Show ${album.albumName} by ${artistsFor(album)}`}
                            aria-pressed={album.albumId === activeId}
                            on:click={() => selectAlbum(album, true)}
                        >
                            <img
                                src={album.imageUrl}
                                alt={`${album.albumName} by ${artistsFor(album)}`}
                                loading="lazy"
                                width={album.imageWidth || 300}
                                height={album.imageHeight || 300}
                            />
                        </button>
                        <figcaption>
                            <span>{album.albumName}</span>
                            <span>{artistsFor(album)}</span>
                            {#if album.lastfmScrobbles}
                                <span>{formatNumber(album.lastfmScrobbles)} listens in {album.lastfmPeriodLabel || 'this period'}</span>
                            {/if}
                        </figcaption>
                    </figure>
                {/each}
            </div>
        </section>
    {:else}
        <section class="empty-listens">
            <p>No albums to show for this period yet</p>
        </section>
    {/if}

    <p class="history-note">
        {#if data.spotifyArchive}
            From my Spotify archive · Plays of at least 80 seconds, grouped by Jakarta time. Early years may be incomplete.
        {:else}
            From Last.fm{data.selectedYear === 2026 ? ' and a Spotify export covering a gap in 2026' : ''} · Jakarta time
        {/if}
    </p>
</div>

<style>
    .listens-shell {
        --surface: #ffffff;
        --surface-soft: #f8fafc;
        --ink: #111827;
        --muted: #64748b;
        --line: #d6dce5;
        --accent: #ff6b00;
        --shadow: rgba(15, 23, 42, 0.16);
        --toggle-selected-bg: #111827;
        --toggle-selected-text: #ffffff;
    }

    :global([data-theme="dark"]) .listens-shell {
        --surface: #050505;
        --surface-soft: #0f172a;
        --ink: #f8fafc;
        --muted: #94a3b8;
        --line: #263241;
        --shadow: rgba(0, 0, 0, 0.48);
        --toggle-selected-bg: #f8fafc;
        --toggle-selected-text: #050505;
    }

    .listens-shell { color: var(--ink); }
    .listens-header, .wall-toolbar, .listening-ledger {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: .25rem .75rem;
    }
    .listens-header { margin-top: 1.75rem; }
    .year-picker, .wall-toggle { display: flex; gap: .35rem; }
    .year-picker select, .year-picker button, .wall-toggle button {
        border: 1px solid var(--line);
        border-radius: .3rem;
        padding: .375rem .625rem;
        color: var(--ink) !important;
        background: var(--surface);
        font: inherit;
        font-size: .8125rem;
        cursor: pointer;
    }
    .year-picker button:hover, .wall-toggle button:hover { border-color: var(--muted); }
    .wall-toggle button.active-wall {
        background: var(--toggle-selected-bg);
        color: var(--toggle-selected-text) !important;
        border-color: var(--toggle-selected-bg);
    }
    .snapshot-date, .year-panel p, .listening-ledger p, .wall-toolbar p,
    .album-summary p, .history-note, .empty-listens p {
        color: var(--muted) !important;
        font-size: .8125rem;
        line-height: 1.5;
    }
    .snapshot-date { margin-top: .25rem; }
    .paused::before {
        content: '';
        display: inline-block;
        width: .4rem;
        height: .55rem;
        margin-right: .3rem;
        border-inline: 2px solid var(--accent);
    }
    .year-panel { margin: 1.25rem 0 .75rem; }
    h2 { font-size: 1.125rem; line-height: 1.375; font-weight: 600; }
    .listening-ledger { border-block: 1px solid var(--line); padding: .625rem 0; }
    .month-bars {
        display: grid;
        grid-template-columns: repeat(12, minmax(0, 1fr));
        gap: .2rem;
        align-items: end;
        margin-top: .5rem;
    }

    .month-bar {
        display: grid;
        gap: 0.3rem;
        justify-items: center;
        min-width: 0;
    }

    .bar-track {
        position: relative;
        display: flex;
        align-items: end;
        justify-content: center;
        width: 100%;
        height: 4.1rem;
        border-bottom: 1px solid var(--line);
    }

    .bar-fill {
        display: block;
        width: 72%;
        min-height: 0.45rem;
        border: 1px solid rgba(255, 107, 0, 0.32);
        border-radius: 0.16rem 0.16rem 0 0;
        background: linear-gradient(180deg, rgba(255, 107, 0, 0.9), rgba(255, 107, 0, 0.36));
    }

    .month-bar > span:last-child {
        color: var(--muted) !important;
        font-size: 0.68rem;
        line-height: 1;
        text-transform: uppercase;
    }

    .wall-toolbar { margin: 1.5rem 0 .75rem; }
    .wall-toolbar p { flex-basis: 100%; }
    .listens-board { min-width: 0; }
    .selected-album {
        position: sticky;
        top: max(.5rem, env(safe-area-inset-top));
        z-index: 12;
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
        gap: .75rem;
        padding: .75rem;
        margin-bottom: .75rem;
        align-items: center;
        border: 1px solid var(--line);
        border-radius: .375rem;
        background: var(--surface);
        box-shadow: 0 6px 12px -10px var(--shadow);
        max-height: 42vh;
        overflow: auto;
    }
    .album-summary { overflow-wrap: anywhere; }
    .album-summary h3 { font-size: 1rem; line-height: 1.25; font-weight: 600; }
    .album-summary a { font-size: .8125rem; }
    .selected-track-list { min-width: 0; }

    .selected-track-list div {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 0.75rem;
        align-items: baseline;
        color: var(--ink);
        font-size: 0.82rem;
        line-height: 1.25;
    }

    .selected-track-list div + div {
        margin-top: 0.38rem;
    }

    .selected-track-list span:first-child {
        min-width: 0;
        color: var(--ink) !important;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .selected-track-list span:last-child {
        color: var(--accent) !important;
        font-size: 0.74rem;
    }

    .selected-album a {
        color: var(--accent) !important;
        text-decoration: underline;
        text-decoration-thickness: 0.08em;
        text-underline-offset: 0.18em;
    }

    .album-wall {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(3.5rem, 1fr));
        gap: .25rem;
        align-items: start;
    }

    figure {
        position: relative;
        margin: 0;
        aspect-ratio: 1;
        border: 1px solid color-mix(in srgb, var(--line) 78%, transparent);
        background: var(--surface-soft);
        overflow: visible;
        transition: opacity 0.2s ease, transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    }

    figure.active-tile {
        z-index: 4;
        border-color: var(--accent);
        box-shadow: 0 20px 38px -28px var(--shadow);
    }

    .album-tile {
        display: block;
        width: 100%;
        height: 100%;
        border: 0;
        background: transparent;
        cursor: pointer;
        padding: 0;
        outline: none;
    }

    .album-tile:focus-visible {
        box-shadow: 0 0 0 3px rgba(255, 107, 0, 0.28);
    }

    img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        background: #111827;
    }

    figcaption {
        position: absolute;
        left: 50%;
        bottom: calc(100% + 0.45rem);
        z-index: 5;
        display: none;
        width: max-content;
        max-width: min(14rem, 65vw);
        transform: translateX(-50%);
        border: 1px solid var(--line);
        border-radius: 0.35rem;
        background: var(--surface);
        box-shadow: 0 16px 28px -22px var(--shadow);
        color: var(--ink);
        padding: 0.45rem 0.55rem;
        pointer-events: none;
    }

    figure:hover figcaption,
    figure:focus-within figcaption {
        display: grid;
        gap: 0.12rem;
    }

    figcaption span:first-child {
        color: var(--ink) !important;
        font-size: 0.78rem;
        line-height: 1.2;
    }

    figcaption span:not(:first-child) {
        color: var(--muted) !important;
        font-size: 0.68rem;
        line-height: 1.2;
    }

    .history-note, .empty-listens { margin-top: 1rem; }
    @media (max-width: 540px) {
        .month-bar > span:last-child { font-size: .625rem; text-transform: none; }
        .wall-toggle button { padding-inline: .5rem; }
        .selected-album { gap: .5rem; padding: .5rem; }
        .album-summary h3 { font-size: .9375rem; }
        .selected-track-list div { gap: .25rem; font-size: .75rem; }
        figcaption { display: none !important; }
    }

    @media (hover: none) {
        figcaption {
            display: none !important;
        }

        .album-wall.pinned-selection figure:not(.active-tile) {
            opacity: 0.42;
        }
    }

    @media (hover: hover) {
        .album-wall:has(figure:hover) figure:not(:hover),
        .album-wall:has(figure:focus-within) figure:not(:focus-within) {
            opacity: 0.42;
        }

        figure:hover,
        figure:focus-within,
        figure.active-tile {
            transform: translateY(-2px) scale(1.04);
        }
    }
</style>
