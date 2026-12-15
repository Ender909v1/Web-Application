import { useEffect, useState } from 'react';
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

function App() {
  const [profile, setProfile] = useState<GitHubProfile>(FALLBACK_PROFILE);
  const [contributions, setContributions] = useState<ContributionDay[]>(() =>
    generateFallbackContributions()
  );
  const [totalContributions, setTotalContributions] = useState<number>(206);
  const [commits, setCommits] = useState<RepoCommit[]>(FALLBACK_COMMITS);
  const [loadingPhase, setLoadingPhase] = useState<'loading' | 'exiting' | 'done'>('loading');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth > 900 : true
  );

  useEffect(() => {
    let active = true;
    const minDelay = new Promise<void>((resolve) => setTimeout(resolve, 700));

    async function loadData() {
      try {
        const [userRes, socialRes, contribRes, commitsRes] = await Promise.allSettled([
          fetch(`https://api.github.com/users/${GITHUB_USERNAME}`),
          fetch(`https://api.github.com/users/${GITHUB_USERNAME}/social_accounts`),
          fetch(`https://github-contributions-api.jogruber.de/v4/${GITHUB_USERNAME}?y=last`),
          fetch(`https://api.github.com/repos/${GITHUB_USERNAME}/${REPO_NAME}/commits?per_page=100`),
        ]);

        if (!active) return;

        let discordUrl = FALLBACK_PROFILE.discordUrl;
        if (socialRes.status === 'fulfilled' && socialRes.value.ok) {
          const socials = (await socialRes.value.json()) as SocialAccountApiItem[];
          const discord = socials.find((s) => s.url.toLowerCase().includes('discord'));
          if (discord?.url) discordUrl = discord.url;
        }

        if (userRes.status === 'fulfilled' && userRes.value.ok) {
          const user = await userRes.value.json();
          setProfile({
            login: user.login || FALLBACK_PROFILE.login,
            name: user.name || FALLBACK_PROFILE.name,
            bio: user.bio || FALLBACK_PROFILE.bio,
            avatar_url: user.avatar_url || FALLBACK_PROFILE.avatar_url,
            html_url: user.html_url || FALLBACK_PROFILE.html_url,
            followers: typeof user.followers === 'number' ? user.followers : FALLBACK_PROFILE.followers,
            following: typeof user.following === 'number' ? user.following : FALLBACK_PROFILE.following,
            public_repos: typeof user.public_repos === 'number' ? user.public_repos : FALLBACK_PROFILE.public_repos,
            discordUrl,
          });
        }

        if (contribRes.status === 'fulfilled' && contribRes.value.ok) {
          const contribData = (await contribRes.value.json()) as ContributionsApiResponse;
          if (Array.isArray(contribData.contributions) && contribData.contributions.length > 0) {
            setContributions(contribData.contributions);
          }
          if (typeof contribData.total?.lastYear === 'number') {
            setTotalContributions(contribData.total.lastYear);
          }
        }

        if (commitsRes.status === 'fulfilled' && commitsRes.value.ok) {
          const rawCommits = (await commitsRes.value.json()) as GitHubCommitApiItem[];
          if (Array.isArray(rawCommits) && rawCommits.length > 0) {
            setCommits(
              rawCommits.map((item) => ({
                sha: item.sha,
                shortSha: item.sha.slice(0, 7),
                message: (item.commit.message || '').split('\n')[0],
                date: item.commit.author?.date || '',
                author: item.author?.login || item.commit.author?.name || GITHUB_USERNAME,
                htmlUrl: item.html_url,
              }))
            );
          }
        }
      } catch {
        // Fallback data already initialized
      } finally {
        await minDelay;
        if (active) {
          setLoadingPhase('exiting');
          setTimeout(() => {
            if (active) setLoadingPhase('done');
          }, 420);
        }
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      {loadingPhase !== 'done' && (
        <LoadingScreen isExiting={loadingPhase === 'exiting'} />
      )}

      <div className={`gh-shell ${loadingPhase !== 'loading' ? 'gh-shell--visible' : ''}`}>
        <ProfileSidebar
          profile={profile}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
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
