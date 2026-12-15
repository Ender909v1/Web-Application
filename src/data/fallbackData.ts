export interface GitHubProfile {
  login: string;
  name: string;
  bio: string;
  avatar_url: string;
  html_url: string;
  followers: number;
  following: number;
  public_repos: number;
  discordUrl: string;
}

export interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface RepoCommit {
  sha: string;
  shortSha: string;
  message: string;
  date: string;
  author: string;
  htmlUrl: string;
}

export const GITHUB_USERNAME = 'Ender909v1';
export const REPO_NAME = 'Web-Application';

export const FALLBACK_PROFILE: GitHubProfile = {
  login: 'Ender909v1',
  name: 'Ender909',
  bio: 'Vietnamese',
  avatar_url: 'https://avatars.githubusercontent.com/u/136669118?v=4',
  html_url: 'https://github.com/Ender909v1',
  followers: 0,
  following: 0,
  public_repos: 9,
  discordUrl: 'https://discord.gg/pkURb485DX',
};

export const PROJECT_APPS = [
  {
    name: 'Letters Social Mini',
    description: 'React News Feed with Props, State, Callbacks & useEffect lifecycle',
    href: '/Web-Application/letters-social/',
    tag: 'Buổi 5',
  },
  {
    name: 'Danh sách sản phẩm',
    description: 'Students & Products list using React Props & Components',
    href: '/Web-Application/students/',
    tag: 'Buổi 4',
  },
];

export const FALLBACK_COMMITS: RepoCommit[] = [
  {
    sha: 'e51ff9f40d011633e30ca2c9f02777442d73d8f2',
    shortSha: 'e51ff9f',
    message: 'Improve Letters Social Mini UI styling',
    date: '2026-12-15T09:45:18+07:00',
    author: 'Ender909v1',
    htmlUrl: 'https://github.com/Ender909v1/Web-Application/commit/e51ff9f40d011633e30ca2c9f02777442d73d8f2',
  },
  {
    sha: '74398437ae8542578f9f92ad0631b3175c6bb020',
    shortSha: '7439843',
    message: 'Auto-build letters-social in GitHub Actions deploy',
    date: '2026-12-15T09:10:37+07:00',
    author: 'Ender909v1',
    htmlUrl: 'https://github.com/Ender909v1/Web-Application/commit/74398437ae8542578f9f92ad0631b3175c6bb020',
  },
  {
    sha: 'f25bebd5a686fa23adfe01ae1aef57773d1d8761',
    shortSha: 'f25bebd',
    message: 'Update small',
    date: '2026-12-15T09:05:55+07:00',
    author: 'Ender909v1',
    htmlUrl: 'https://github.com/Ender909v1/Web-Application/commit/f25bebd5a686fa23adfe01ae1aef57773d1d8761',
  },
  {
    sha: 'd27869bd90e27a42ecf35539ab40c9e55956e2f3',
    shortSha: 'd27869b',
    message: 'Add Letters Social Mini project and link',
    date: '2026-12-15T08:57:35+07:00',
    author: 'Ender909v1',
    htmlUrl: 'https://github.com/Ender909v1/Web-Application/commit/d27869bd90e27a42ecf35539ab40c9e55956e2f3',
  },
  {
    sha: '3b900a9e9da631db087e18f005d0e52578cad8c1',
    shortSha: '3b900a9',
    message: 'Add link to students project',
    date: '2026-12-08T10:57:23+07:00',
    author: 'Ender909v1',
    htmlUrl: 'https://github.com/Ender909v1/Web-Application/commit/3b900a9e9da631db087e18f005d0e52578cad8c1',
  },
  {
    sha: 'd244e5389eb9e36a71e870fddf1656e27387ff24',
    shortSha: 'd244e53',
    message: 'Products list with props & total price',
    date: '2026-12-08T10:47:00+07:00',
    author: 'Ender909v1',
    htmlUrl: 'https://github.com/Ender909v1/Web-Application/commit/d244e5389eb9e36a71e870fddf1656e27387ff24',
  },
  {
    sha: 'f2175f79e34821df774e73ea1f441fa9e3a55d92',
    shortSha: 'f2175f7',
    message: 'Fix JSX syntax and restore logo imports',
    date: '2026-12-03T10:25:17+07:00',
    author: 'Ender909v1',
    htmlUrl: 'https://github.com/Ender909v1/Web-Application/commit/f2175f79e34821df774e73ea1f441fa9e3a55d92',
  },
  {
    sha: 'a356e29aaa0f47e7909f20b1a73dd8813e19da7a',
    shortSha: 'a356e29',
    message: 'fix',
    date: '2026-12-03T10:23:48+07:00',
    author: 'Ender909v1',
    htmlUrl: 'https://github.com/Ender909v1/Web-Application/commit/a356e29aaa0f47e7909f20b1a73dd8813e19da7a',
  },
  {
    sha: '7773f7a91bfadf0c804d2b2f6e6dc8e2296c6848',
    shortSha: '7773f7a',
    message: 'Center student info on wide screens',
    date: '2026-12-03T10:19:50+07:00',
    author: 'Ender909v1',
    htmlUrl: 'https://github.com/Ender909v1/Web-Application/commit/7773f7a91bfadf0c804d2b2f6e6dc8e2296c6848',
  },
  {
    sha: '8547f146ec6b4750b454f128c0a005947b0a7ad9',
    shortSha: '8547f14',
    message: 'Keep only app link in README',
    date: '2026-12-03T10:13:02+07:00',
    author: 'Ender909v1',
    htmlUrl: 'https://github.com/Ender909v1/Web-Application/commit/8547f146ec6b4750b454f128c0a005947b0a7ad9',
  },
  {
    sha: '5d1184addf44c3485a5bb67f9d3251f097b1dbdd',
    shortSha: '5d1184a',
    message: 'Replace with React web app and deploy to GitHub Pages',
    date: '2026-12-03T10:08:19+07:00',
    author: 'Ender909v1',
    htmlUrl: 'https://github.com/Ender909v1/Web-Application/commit/5d1184addf44c3485a5bb67f9d3251f097b1dbdd',
  },
  {
    sha: '64a4e7ac11a802c2ea4174104986ef922a50c8dd',
    shortSha: '64a4e7a',
    message: 'Deploy web build to GitHub Pages',
    date: '2026-12-03T09:54:57+07:00',
    author: 'Ender909v1',
    htmlUrl: 'https://github.com/Ender909v1/Web-Application/commit/64a4e7ac11a802c2ea4174104986ef922a50c8dd',
  },
  {
    sha: 'e78969fbe7f49c215e518dd8fb0fcbc9dfa34b73',
    shortSha: 'e78969f',
    message: 'FIrst commit',
    date: '2026-12-03T08:47:14+07:00',
    author: 'Ender909v1',
    htmlUrl: 'https://github.com/Ender909v1/Web-Application/commit/e78969fbe7f49c215e518dd8fb0fcbc9dfa34b73',
  },
  {
    sha: '2082f616626e89a656429d5e7c18eb288430fd87',
    shortSha: '2082f61',
    message: 'Initial commit',
    date: '2026-11-30T14:00:20+07:00',
    author: 'Ender909v1',
    htmlUrl: 'https://github.com/Ender909v1/Web-Application/commit/2082f616626e89a656429d5e7c18eb288430fd87',
  },
];

export function generateFallbackContributions(): ContributionDay[] {
  const days: ContributionDay[] = [];
  const today = new Date();
  for (let i = 364; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    days.push({ date: iso, count: 0, level: 0 });
  }
  return days;
}
