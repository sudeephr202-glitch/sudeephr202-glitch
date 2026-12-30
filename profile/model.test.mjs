import test from 'node:test';
import assert from 'node:assert/strict';
import { dates, percentages, streaks } from './model.mjs';
import { collect } from './fetch.mjs';
const st = (arr) => streaks(arr.map((count, date) => ({ date, count })));
test('streaks include yesterday when today has not finished', () => {
  assert.deepEqual(st([1, 1, 1, 0, 2, 0]), { longest: [0, 1, 2], current: [4], total: 5 });
  assert.deepEqual(st([1, 0, 0]).current, []);
  assert.deepEqual(st([0, 0]).longest, []);
  assert.equal(st([1, 1, 1]).current.length, 3);
  assert.deepEqual(st([1, 0, 1]).longest, [2]);
});
test('a full UTC window works across leap day', () => {
  const range = dates('2024-03-20');
  assert.equal(range.length, 365);
  assert(range.includes('2024-02-29'));
  assert.equal(range.at(-1), '2024-03-20');
});
test('largest remainders give exactly 100 cells', () => {
  assert.deepEqual(percentages({}), []);
  for (const count of [1, 3, 6, 7, 24]) {
    const rows = percentages(Object.fromEntries(Array.from({ length: count }, (_, i) => ['Lang' + i, 1])));
    assert.equal(
      rows.reduce((s, l) => s + l.value, 0),
      100,
    );
    assert(rows.length <= 6);
    if (count > 6) assert.equal(rows.at(-1).name, 'Other');
  }
});
test('public data query follows both pagination cursors and keeps zero days', async () => {
  const now = new Date('2026-12-30T12:00:00Z');
  const range = dates('2026-12-30');
  const page = (size, next) => ({
    pageInfo: { hasNextPage: next, endCursor: 'b' },
    edges: [{ size, node: { name: 'Python' } }],
  });
  const data = await collect(async (q, vars) => {
    if (q.includes('query Activity'))
      return {
        user: {
          followers: { totalCount: 9 },
          contributionsCollection: {
            totalCommitContributions: 20,
            totalPullRequestContributions: 5,
            totalIssueContributions: 3,
            contributionCalendar: {
              weeks: [{ contributionDays: range.map((date) => ({ date, contributionCount: 0 })) }],
            },
          },
        },
      };
    if (q.includes('query More')) return { repository: { languages: page(11, false) } };
    return {
      user: {
        repositories: {
          nodes: [{ name: 'example', stargazerCount: 4, languages: page(15, !vars.cursor) }],
          pageInfo: { hasNextPage: !vars.cursor, endCursor: 'a' },
        },
      },
    };
  }, now);
  assert.equal(data.languages.Python, 41);
  assert.equal(data.repos, 2);
  assert.equal(data.stars, 8);
  assert.equal(data.days.length, 365);
  assert.equal(data.followers, 9);
});
test('missing data cannot overwrite cached activity', async () => {
  await assert.rejects(
    collect(async () => ({ user: null })),
    /Unknown profile/,
  );
});
