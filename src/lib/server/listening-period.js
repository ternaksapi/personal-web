const jakartaYear = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Jakarta', year: 'numeric' });

export function listeningYear(snapshot) {
    const start = Date.parse(snapshot?.stats?.year?.periodStart);
    return Number.isFinite(start) ? Number(jakartaYear.format(start)) : null;
}

// Use the year the plays belong to, even when a sync misses New Year's Day.
export function listeningPeriod(snapshot, archivedYears, requestedYear, now = new Date()) {
    const snapshotYear = listeningYear(snapshot);
    const currentYear = Number(jakartaYear.format(now));
    const years = [...new Set([...archivedYears, snapshotYear])]
        .filter(year => year && year <= currentYear)
        .sort((a, b) => b - a);
    const selectedYear = requestedYear === null ? years[0] : Number(requestedYear);
    if (!years.includes(selectedYear)) return null;

    return { selectedYear, years };
}

export function selectSummary(latest, saved, { selectedYear, years }, now = new Date()) {
    const useLatest = listeningYear(latest) === selectedYear &&
        (!saved || Date.parse(latest.generatedAt) >= Date.parse(saved.generatedAt));
    const snapshot = useLatest ? latest : saved;
    const spotifyArchive = !useLatest && saved.source !== 'lastfm';
    // Allow two missed six-hour refreshes before flagging the data.
    const age = now.getTime() - Date.parse(snapshot.generatedAt);
    const stale = selectedYear === years[0] && !spotifyArchive &&
        (!Number.isFinite(age) || age > 12 * 60 * 60 * 1000);
    return { snapshot, spotifyArchive, stale };
}
