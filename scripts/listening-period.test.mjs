import assert from 'node:assert/strict';
import test from 'node:test';
import { listeningPeriod, selectSummary } from '../src/lib/server/listening-period.js';

const summary = (year, generatedAt) => ({
    generatedAt,
    stats: { year: { periodStart: new Date(year + '-01-01T00:00:00+07:00').toISOString() } }
});
const saved = { ...summary(2026, '2026-12-01T06:17:22Z'), source: 'lastfm' };
const archives = [2025, 2026];
const january = new Date('2026-12-31T18:00:00Z');

test('Jakarta rollover never relabels December plays as the new year', () => {
    const period = listeningPeriod(saved, archives, null, january);
    assert.deepEqual(period, { selectedYear: 2026, years: [2026, 2025] });
    assert.equal(listeningPeriod(saved, archives, '2027', january), null);
    assert.equal(selectSummary(saved, saved, period, january).stale, true);
});

test('a newer saved summary beats the old offline fallback', () => {
    const fallback = summary(2026, '2026-07-30T17:23:28Z');
    const period = listeningPeriod(fallback, archives, null, january);
    assert.equal(selectSummary(fallback, saved, period, january).snapshot, saved);
});

test('a December export supersedes the stalled sync until a newer snapshot arrives', () => {
    const manual = { ...summary(2026, '2026-12-31T03:36:35Z'), source: 'lastfm', manualImport: true };
    const period = listeningPeriod(saved, archives, null, january);
    const imported = selectSummary(saved, manual, period, january);
    assert.equal(imported.snapshot, manual);
    assert.equal(imported.spotifyArchive, false);
    const refreshed = summary(2026, '2026-12-31T16:30:00Z');
    assert.equal(selectSummary(refreshed, manual, period, january).snapshot, refreshed);
});

test('a successful January sync restores fresh stats and keeps the December summary available', () => {
    const live = summary(2027, '2026-12-31T17:30:00Z');
    const period = listeningPeriod(live, archives, null, january);
    assert.deepEqual(period.years, [2027, 2026, 2025]);
    assert.deepEqual(selectSummary(live, null, period, january), { snapshot: live, stale: false, spotifyArchive: false });
    const previous = listeningPeriod(live, archives, '2026', january);
    assert.deepEqual(selectSummary(live, saved, previous, january), { snapshot: saved, stale: false, spotifyArchive: false });
});

test('Spotify archives have no live sync warning', () => {
    const archive = summary(2025, '2026-09-30T19:49:13Z');
    const period = listeningPeriod(saved, archives, '2025', january);
    assert.deepEqual(selectSummary(saved, archive, period, january), { snapshot: archive, stale: false, spotifyArchive: true });
});
