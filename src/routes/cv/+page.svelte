<script>
    import Header from '$lib/header.svelte';

    const paragonPhotos = [
        {
            src: '/paragon1.jpeg', width: 960, height: 1280, rotation: -5,
            alt: 'Haikal in front of the red ParagonCorp wall'
        },
        {
            src: '/paragon2.jpeg', width: 1280, height: 720, rotation: 3,
            alt: 'Paragon interns standing together at the office'
        },
        {
            src: '/paragon3.jpeg', width: 720, height: 1280, rotation: -3,
            alt: 'Haikal with the group at ParagonCorp'
        }
    ];

    const superbankPhotos = [
        {
            src: '/supa1.jpeg', width: 720, height: 1280, rotation: 3,
            alt: 'Haikal posing beside a green mascot at Superbank'
        },
        {
            src: '/supa2.jpeg', width: 768, height: 1024, rotation: -5,
            alt: 'Superbank group photo beneath the company’s S logo'
        },
        {
            src: '/supa3.jpeg', width: 960, height: 1280, rotation: 5,
            alt: 'Three colleagues posing playfully at Superbank'
        }
    ];

    const ojkPhotos = [
        {
            src: '/ojk1.jpeg', width: 960, height: 1280, rotation: -3,
            alt: 'Group photo under the OJK sign'
        },
        {
            src: '/ojk2.jpeg', width: 960, height: 1280, rotation: 3,
            alt: 'A group on stage at an OJK event'
        },
        {
            src: '/ojk3.jpeg', width: 1280, height: 960, rotation: -4,
            alt: 'Haikal and colleagues holding certificates at OJK'
        }
    ];
</script>

<svelte:head>
    <title>Works · Muhammad Yusuf Haikal</title>
</svelte:head>

{#snippet photoStrip(photos)}
    <div class="photos">
        {#each photos as photo (photo.src)}
            <figure style:--rotation="{photo.rotation}deg">
                <img
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    loading="lazy"
                    decoding="async"
                />
            </figure>
        {/each}
    </div>
{/snippet}

<div class="works w-full max-w-md space-y-7 md:max-w-lg">
    <Header />

    <header class="flex flex-wrap items-baseline justify-between gap-x-4">
        <h1 class="text-2xl font-bold">Work, so far</h1>
        <a href="https://drive.google.com/file/d/1ykB4pjpQHVrI5mB_AYStJrc6oCgxsEoi/view?usp=sharing" target="_blank" rel="noopener noreferrer">[Résumé ↗]</a>
    </header>

    <ol class="timeline" aria-label="Work experience, newest first">
        <li>
            <p class="date">Right now</p>
            <h2>SPX Express <span>Product + Engineering at SPX, Shopee Apprentice Program</span></h2>
            <p class="description">turns out parcels need software too</p>
        </li>
        <li>
            <p class="date">Apr – Jul 2026</p>
            <h2>ParagonCorp <span>Data Scientist Intern</span></h2>
            <p class="description">taught LLMs to watch <abbr title="beauty and personal care">BPC</abbr> videos</p>
            {@render photoStrip(paragonPhotos)}
        </li>
        <li>
            <p class="date">Feb – Apr 2026</p>
            <h2>Superbank <span>IT Audit Intern</span></h2>
            <p class="description">asked the bank to show its work</p>
            {@render photoStrip(superbankPhotos)}
        </li>
        <li>
            <p class="date">Jul – Nov 2025</p>
            <h2>Otoritas Jasa Keuangan <span>Junior Supervisor · Digital Services and Cybersecurity Specialist Group</span></h2>
            <p class="description">asked three clouds for their paperwork</p>
            {@render photoStrip(ojkPhotos)}
        </li>
        <li>
            <p class="date">Aug 2024 – Jun 2025</p>
            <h2>Universitas Indonesia <span>Teaching Assistant · Faculty of Computer Science</span></h2>
            <p class="description">read state machines for a semester, then other people’s code</p>
        </li>
    </ol>

    <div class="more">
        <section>
            <h2>Projects</h2>
            <ul>
                <li>Stocksboard</li>
                <li><a href="http://ristek.link/heatsafe" target="_blank" rel="noopener noreferrer">Heat-Safe Route Generator ↗</a></li>
                <li><a href="https://ristek.link/cloudaudit" target="_blank" rel="noopener noreferrer">Cloud Audit Dashboard ↗</a></li>
                <li><a href="https://ristek.link/aireport" target="_blank" rel="noopener noreferrer">AI Report Generator ↗</a></li>
                <li><a href="https://ristek.link/datividia9" target="_blank" rel="noopener noreferrer">Food Commodity Price Forecasting ↗</a></li>
                <li><a href="http://ristek.link/TanamPrototype" target="_blank" rel="noopener noreferrer">Tanam ↗</a></li>
            </ul>
        </section>
        <section>
            <h2>Education</h2>
            <p>Computer Science<br />Universitas Indonesia<br />2022–2026</p>
        </section>
    </div>

    <div class="flex flex-wrap gap-x-3 print:hidden">
        <a href="mailto:yusufhaikaln7@gmail.com">[Email]</a>
        <a href="https://www.linkedin.com/in/muhammad-yusuf-haikal/">[LinkedIn]</a>
        <a href="https://github.com/ternaksapi">[GitHub]</a>
    </div>
</div>

<style>
    .works {
        --muted: #525d6c;
        --line: #b5bdc8;
        --frame: #fafafa;
        --shadow: 1px 3px 6px rgb(0 0 0 / 18%), 0 0 1px rgb(0 0 0 / 45%);
    }

    :global([data-theme="dark"]) .works {
        --muted: #b1bccb;
        --line: #586271;
        --frame: #1f1f1f;
        --shadow: 0 0 1px rgb(255 255 255 / 65%), 0 4px 20px rgb(147 197 253 / 18%);
    }

    .date, .description {
        color: var(--muted);
    }

    a:hover, .more a {
        text-decoration: underline;
        text-underline-offset: 0.2em;
    }

    .timeline li {
        position: relative;
        padding-left: 1.625rem;
        break-inside: avoid;
    }

    .timeline li:not(:last-child) {
        padding-bottom: 1.625rem;
    }

    .timeline li:not(:last-child)::before {
        content: '';
        position: absolute;
        left: 8px;
        top: calc(0.6875rem + 3px);
        height: calc(100% - 7px);
        width: 1px;
        background: var(--line);
    }

    .timeline li::after {
        content: '';
        position: absolute;
        top: calc(0.6875rem - 4px);
        left: 5px;
        width: 7px;
        height: 7px;
        border: 1px solid var(--muted);
    }

    .timeline li:first-child::after {
        border-color: currentColor;
        background: currentColor;
    }

    .date {
        float: right;
        margin-left: 0.75rem;
        font-size: 0.75rem;
        line-height: 1.375rem;
    }

    .timeline h2 {
        font-size: 1.125rem;
        font-weight: 600;
        line-height: 1.375rem;
    }

    .timeline h2 span {
        display: block;
        margin-top: 0.125rem;
        font-size: 0.875rem;
        line-height: 1.125rem;
        text-wrap: pretty;
    }

    .description {
        font-size: 0.8125rem;
        line-height: 1.125rem;
        margin-top: 0.25rem;
        text-wrap: pretty;
    }

    .photos {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 3%;
        max-width: 23rem;
        margin: 1rem 0.375rem 0.25rem;
    }

    figure {
        position: relative;
        transform-origin: 50% 10%;
        transform: rotate(var(--rotation));
        background-color: var(--frame);
        padding: 0.25rem;
        box-shadow: var(--shadow);
        transition: transform 0.25s ease, background-color 0.3s ease, box-shadow 0.3s ease;
    }

    figure img {
        width: 100%;
        height: auto;
        aspect-ratio: 1;
        object-fit: cover;
    }

    figure:nth-child(2) {
        top: 5px;
    }

    @media (hover: hover) and (prefers-reduced-motion: no-preference) {
        figure:hover {
            z-index: 1;
            transform: scale(1.05);
        }
    }

    .more {
        border-top: 1px solid var(--line);
        padding-top: 1rem;
        display: grid;
        grid-template-columns: 1.5fr 1fr;
        gap: 1rem;
        line-height: 1.45;
    }

    .more h2 {
        font-size: 1.25rem;
        line-height: 1.2;
        margin-bottom: 0.375rem;
    }

    @media (max-width: 500px) {
        figure {
            padding: 0.1875rem;
        }

        .more {
            grid-template-columns: 1fr;
        }
    }
</style>
