import { config as cfg, streaks, percentages } from './model.mjs';
export function layout(data) {
  const { longest, current, total } = streaks(data.days);
  const prefix = data.sample ? 'Sample data. ' : '';
  return [
    [{ key: 'header', alt: cfg.fullName + ' · ' + cfg.role + ' · ' + cfg.location }],
    [{ key: 'about', alt: cfg.about.map((v) => v.date + ' — ' + v.message).join('. ') }],
    [{ key: 'stack', alt: 'Stack: ' + cfg.stack.map((v) => v[0]).join(', ') }],
    [
      {
        key: 'stats',
        alt:
          prefix +
          data.commits +
          ' commits, ' +
          data.prs +
          ' PRs, ' +
          data.issues +
          ' issues over 365 days. ' +
          data.stars +
          ' stars, ' +
          data.repos +
          ' public non-fork repos, ' +
          data.followers +
          ' followers.',
      },
      {
        key: 'languages',
        alt:
          prefix +
          'Language share: ' +
          (percentages(data.languages)
            .map((l) => l.name + ' ' + (l.value || '<1') + '%')
            .join(', ') || 'no language data'),
      },
    ],
    [
      {
        key: 'streak',
        alt:
          prefix +
          total +
          ' contributions in 365 days. Current streak ' +
          current.length +
          ' days. Longest streak ' +
          longest.length +
          ' days.',
      },
    ],
    [{ key: 'projects', alt: 'Selected projects' }],
    ...[0, 2].map((n) =>
      cfg.projects
        .slice(n, n + 2)
        .map((p, i) => ({ key: 'project-' + (n + i + 1), href: p.url, alt: p.repo + ': ' + p.description })),
    ),
    cfg.links.map(([label, href], i) => ({
      key: 'link-' + (i + 1),
      href,
      alt: label + ' · ' + cfg.fullName,
    })),
    [{ key: 'footer', alt: 'git push origin main · Everything up-to-date' }],
  ];
}
