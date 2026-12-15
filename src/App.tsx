import { useCallback, useEffect, useState } from 'react';
import {
  FALLBACK_COMMITS,
  FALLBACK_PROFILE,
  GITHUB_USERNAME,
  REPO_NAME,
  generateFallbackContributions,
} from './data/fallbackData';
import type { ContributionDay, GitHubProfile, RepoCommit } from './data/fallbackData';
import { LoadingScreen } from './components/LoadingScreen';
import { ProfileSidebar } from './components/ProfileSidebar';
import { ContributionGraph } from './components/ContributionGraph';
import { ProjectLinksSection } from './components/ProjectLinksSection';
import { ChangelogSection } from './components/ChangelogSection';
import './App.css';

interface GitHubCommitApiItem {
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author?: {
      name?: string;
      date?: string;
    };
  };
  author?: {
    login?: string;
  } | null;
}

interface SocialAccountApiItem {
  provider: string;
  url: string;
}

interface ContributionsApiResponse {
  total?: {
    lastYear?: number;
  };
  contributions?: ContributionDay[];
}

interface CachedDashboardData {
  timestamp: number;
  profile: GitHubProfile;
  contributions: ContributionDay[];
  totalContributions: number;
  commits: RepoCommit[];
}

const CACHE_KEY = `gh_dashboard_cache_v1_${GITHUB_USERNAME}_${REPO_NAME}`;
const CACHE_TTL_MS = 5 * 60 * 1000;

function readCache(): CachedDashboardData | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedDashboardData;
    if (
      !parsed ||
      typeof parsed.timestamp !== 'number' ||
      !Array.isArray(parsed.contributions) ||
      !Array.isArray(parsed.commits)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(data: CachedDashboardData) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function App() {
  const [initialCache] = useState<CachedDashboardData | null>(() => readCache());
  const [profile, setProfile] = useState<GitHubProfile>(
    () => initialCache?.profile ?? FALLBACK_PROFILE
  );
  const [contributions, setContributions] = useState<ContributionDay[]>(
    () => initialCache?.contributions ?? generateFallbackContributions()
  );
  const [totalContributions, setTotalContributions] = useState<number>(
    () => initialCache?.totalContributions ?? 206
  );
  const [commits, setCommits] = useState<RepoCommit[]>(
    () => initialCache?.commits ?? FALLBACK_COMMITS
  );
  const [loadingPhase, setLoadingPhase] = useState<'loading' | 'exiting' | 'done'>(() =>
    initialCache ? 'done' : 'loading'
  );
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth > 900 : true
  );

  const handleCloseSidebar = useCallback(() => {
    setSidebarOpen(false);
  }, []);

  useEffect(() => {
    const isFresh =
      initialCache !== null && Date.now() - initialCache.timestamp < CACHE_TTL_MS;
    if (isFresh) return;

    let active = true;
    const minDelay = initialCache
      ? Promise.resolve()
      : new Promise<void>((resolve) => setTimeout(resolve, 320));

    async function loadData() {
      let nextProfile = initialCache?.profile ?? FALLBACK_PROFILE;
      let nextContributions = initialCache?.contributions ?? generateFallbackContributions();
      let nextTotal = initialCache?.totalContributions ?? 206;
      let nextCommits = initialCache?.commits ?? FALLBACK_COMMITS;

      try {
        const [userRes, socialRes, contribRes, commitsRes] = await Promise.allSettled([
          fetch(`https://api.github.com/users/${GITHUB_USERNAME}`),
          fetch(`https://api.github.com/users/${GITHUB_USERNAME}/social_accounts`),
          fetch(`https://github-contributions-api.jogruber.de/v4/${GITHUB_USERNAME}?y=last`),
          fetch(`https://api.github.com/repos/${GITHUB_USERNAME}/${REPO_NAME}/commits?per_page=100`),
        ]);

        if (!active) return;

        let discordUrl = nextProfile.discordUrl;
        if (socialRes.status === 'fulfilled' && socialRes.value.ok) {
          const socials = (await socialRes.value.json()) as SocialAccountApiItem[];
          const discord = socials.find((s) => s.url.toLowerCase().includes('discord'));
          if (discord?.url) discordUrl = discord.url;
        }

        if (userRes.status === 'fulfilled' && userRes.value.ok) {
          const user = await userRes.value.json();
          nextProfile = {
            login: user.login || FALLBACK_PROFILE.login,
            name: user.name || FALLBACK_PROFILE.name,
            bio: user.bio || FALLBACK_PROFILE.bio,
            avatar_url: user.avatar_url || FALLBACK_PROFILE.avatar_url,
            html_url: user.html_url || FALLBACK_PROFILE.html_url,
            followers:
              typeof user.followers === 'number' ? user.followers : FALLBACK_PROFILE.followers,
            following:
              typeof user.following === 'number' ? user.following : FALLBACK_PROFILE.following,
            public_repos:
              typeof user.public_repos === 'number'
                ? user.public_repos
                : FALLBACK_PROFILE.public_repos,
            discordUrl,
          };
          setProfile(nextProfile);
        }

        if (contribRes.status === 'fulfilled' && contribRes.value.ok) {
          const contribData = (await contribRes.value.json()) as ContributionsApiResponse;
          if (Array.isArray(contribData.contributions) && contribData.contributions.length > 0) {
            nextContributions = contribData.contributions;
            setContributions(nextContributions);
          }
          if (typeof contribData.total?.lastYear === 'number') {
            nextTotal = contribData.total.lastYear;
            setTotalContributions(nextTotal);
          }
        }

        if (commitsRes.status === 'fulfilled' && commitsRes.value.ok) {
          const rawCommits = (await commitsRes.value.json()) as GitHubCommitApiItem[];
          if (Array.isArray(rawCommits) && rawCommits.length > 0) {
            nextCommits = rawCommits.map((item) => ({
              sha: item.sha,
              shortSha: item.sha.slice(0, 7),
              message: (item.commit.message || '').split('\n')[0],
              date: item.commit.author?.date || '',
              author: item.author?.login || item.commit.author?.name || GITHUB_USERNAME,
              htmlUrl: item.html_url,
            }));
            setCommits(nextCommits);
          }
        }

        writeCache({
          timestamp: Date.now(),
          profile: nextProfile,
          contributions: nextContributions,
          totalContributions: nextTotal,
          commits: nextCommits,
        });
      } catch {
        // Fallback/cached data already initialized
      } finally {
        await minDelay;
        if (active && !initialCache) {
          setLoadingPhase('exiting');
          setTimeout(() => {
            if (active) setLoadingPhase('done');
          }, 320);
        }
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [initialCache]);

  return (
    <>
      {loadingPhase !== 'done' && (
        <LoadingScreen isExiting={loadingPhase === 'exiting'} />
      )}

      <div
        className={`gh-shell ${loadingPhase !== 'loading' ? 'gh-shell--visible' : ''} ${
          sidebarOpen ? 'gh-shell--sidebar-open' : 'gh-shell--sidebar-closed'
        }`}
      >
        <ProfileSidebar
          profile={profile}
          isOpen={sidebarOpen}
          onClose={handleCloseSidebar}
        />

        <main className="main-scroll-pane">
          <div className="main-content-container">
            <div className="top-toolbar">
              <button
                type="button"
                className="sidebar-toggle-btn"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-expanded={sidebarOpen}
                aria-label={sidebarOpen ? 'Hide profile sidebar' : 'Show profile sidebar'}
              >
                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path d="M1 2.75A.75.75 0 0 1 1.75 2h12.5a.75.75 0 0 1 0 1.5H1.75A.75.75 0 0 1 1 2.75Zm0 5A.75.75 0 0 1 1.75 7h12.5a.75.75 0 0 1 0 1.5H1.75A.75.75 0 0 1 1 7.75ZM1.75 12h12.5a.75.75 0 0 1 0 1.5H1.75a.75.75 0 0 1 0-1.5Z" />
                </svg>
                <span>{sidebarOpen ? 'Hide Profile' : 'Show Profile'}</span>
              </button>
            </div>

            <ContributionGraph
              contributions={contributions}
              totalLastYear={totalContributions}
              username={profile.login}
            />

            <ProjectLinksSection />

            <ChangelogSection commits={commits} />

            <footer className="gh-footer">
              <span>© 2026 {profile.login} · {REPO_NAME}</span>
              <a
                href={`https://github.com/${GITHUB_USERNAME}/${REPO_NAME}`}
                target="_blank"
                rel="noreferrer"
              >
                GitHub Source
              </a>
            </footer>
          </div>
        </main>
      </div>
    </>
  );
}

export default App;
