import { mkdir, rename, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { config, dates, iso } from './model.mjs';

const summary = `query Activity($login:String!, $from:DateTime!, $to:DateTime!) {
  user(login:$login) {
    followers { totalCount }
    contributionsCollection(from:$from,to:$to) {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
  }
}`;
const repositories = `query Projects($login:String!, $cursor:String) {
  user(login:$login) {
    repositories(first:40,after:$cursor,ownerAffiliations:[OWNER],privacy:PUBLIC,isFork:false,orderBy:{field:NAME,direction:ASC}) {
      pageInfo { hasNextPage endCursor }
      nodes { name stargazerCount languages(first:30, orderBy:{field:SIZE,direction:DESC}) {
        pageInfo { hasNextPage endCursor } edges {size node {name}}
      } }
    }
  }
}`;
const extraLanguages = `query More($login:String!, $repo:String!, $cursor:String!) {
  repository(owner:$login,name:$repo) {
    languages(first:100,after:$cursor,orderBy:{field:SIZE,direction:DESC}){
      pageInfo {hasNextPage endCursor} edges {size node {name}}
    }
  }
}`;

async function request(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      authorization: 'Bearer ' + process.env.GITHUB_TOKEN,
      'content-type': 'application/json',
      'user-agent': 'profile-squares',
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw Error('GitHub returned HTTP ' + res.status);
  const json = await res.json();
  if (json.errors?.length) throw Error(json.errors.map((e) => e.message).join(' / '));
  if (!json.data) throw Error('No data returned');
  return json.data;
}
export async function collect(query = request, now = new Date()) {
  const login = config.username,
    range = dates(iso(now));
  const { user } = await query(summary, { login, from: range[0] + 'T00:00:00Z', to: now.toISOString() });
  if (!user) throw Error('Unknown profile ' + login);
  const a = user.contributionsCollection;
  const byDay = new Map(
    a.contributionCalendar.weeks.flatMap((w) => w.contributionDays.map((d) => [d.date, d.contributionCount])),
  );
  const days = range.map((date) => {
    if (!Number.isSafeInteger(byDay.get(date))) throw Error('Incomplete calendar for ' + date);
    return { date, count: byDay.get(date) };
  });
  const languages = Object.create(null);
  let stars = 0,
    repos = 0,
    cursor = null;
  do {
    const page = (await query(repositories, { login, cursor })).user.repositories;
    for (const repo of page.nodes) {
      stars += repo.stargazerCount;
      repos++;
      let lang = repo.languages;
      while (lang) {
        for (const { node, size } of lang.edges) languages[node.name] = (languages[node.name] || 0) + size;
        lang = lang.pageInfo.hasNextPage
          ? (await query(extraLanguages, { login, repo: repo.name, cursor: lang.pageInfo.endCursor }))
              .repository.languages
          : null;
      }
    }
    cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (cursor);
  return {
    username: login,
    days,
    commits: a.totalCommitContributions,
    prs: a.totalPullRequestContributions,
    issues: a.totalIssueContributions,
    stars,
    repos,
    followers: user.followers.totalCount,
    languages,
  };
}
async function main() {
  if (!process.env.GITHUB_TOKEN) {
    console.log('No GITHUB_TOKEN. Keeping any saved data. Otherwise cards will show Sample data.');
    return;
  }
  const data = await collect();
  const dir = new URL('data/', import.meta.url);
  await mkdir(dir, { recursive: true });
  await writeFile(new URL('github.tmp', dir), JSON.stringify(data, null, 2) + '\n');
  await rename(new URL('github.tmp', dir), new URL('github.json', dir));
  console.log('Saved public GitHub activity for ' + data.username);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
