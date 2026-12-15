import { memo } from 'react';
import type { GitHubProfile } from '../data/fallbackData';

interface ProfileSidebarProps {
  profile: GitHubProfile;
  isOpen: boolean;
  onClose: () => void;
}

function getSizedAvatar(url: string): string {
  if (!url.includes('avatars.githubusercontent.com')) return url;
  return url.includes('?') ? `${url}&s=256` : `${url}?s=256`;
}

export const ProfileSidebar = memo(function ProfileSidebar({
  profile,
  isOpen,
  onClose,
}: ProfileSidebarProps) {
  const discordDisplay = profile.discordUrl.replace(/^https?:\/\//, '');

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'sidebar-backdrop--open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`profile-sidebar ${isOpen ? 'profile-sidebar--open' : 'profile-sidebar--closed'}`}
        aria-label="GitHub profile sidebar"
        aria-hidden={!isOpen}
      >
        <div className="profile-inner">
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close profile sidebar"
            title="Hide sidebar"
          >
            ✕
          </button>

          <div className="avatar-wrapper">
            <img
              src={getSizedAvatar(profile.avatar_url)}
              alt={`${profile.login} avatar`}
              width={188}
              height={188}
              decoding="async"
              fetchPriority="high"
              className="profile-avatar"
            />
            <span className="status-badge" title="Active on GitHub">
              <span className="status-dot" />
            </span>
          </div>

          <div className="profile-identity">
            <h1 className="profile-name">{profile.name || profile.login}</h1>
            <a
              href={profile.html_url}
              target="_blank"
              rel="noreferrer"
              className="profile-handle"
            >
              {profile.login}
            </a>
          </div>

          {profile.bio && <p className="profile-bio">{profile.bio}</p>}

          <a
            href={profile.html_url}
            target="_blank"
            rel="noreferrer"
            className="gh-follow-btn"
          >
            <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true">
              <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
            </svg>
            View GitHub Profile
          </a>

          <div className="profile-meta-list">
            <div className="profile-stats-row">
              <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true">
                <path d="M2 5.5a3.5 3.5 0 1 1 5.898 2.549 5.508 5.508 0 0 1 3.034 4.084.75.75 0 1 1-1.482.235 4 4 0 0 0-7.9 0 .75.75 0 0 1-1.482-.236A5.507 5.507 0 0 1 3.102 8.05 3.493 3.493 0 0 1 2 5.5ZM11 4a3.001 3.001 0 0 1 2.22 5.018 5.01 5.01 0 0 1 2.56 3.012.749.749 0 0 1-.885.954.752.752 0 0 1-.549-.514 3.507 3.507 0 0 0-2.522-2.372.75.75 0 0 1-.574-.73v-.352a.75.75 0 0 1 .416-.672A1.5 1.5 0 0 0 11 5.5.75.75 0 0 1 11 4Zm-5.5-.5a2 2 0 1 0-.001 3.999A2 2 0 0 0 5.5 3.5Z" />
              </svg>
              <span>
                <strong>{profile.followers}</strong> followers ·{' '}
                <strong>{profile.following}</strong> following ·{' '}
                <strong>{profile.public_repos}</strong> repos
              </span>
            </div>

            <a
              href={profile.discordUrl}
              target="_blank"
              rel="noreferrer"
              className="discord-link-row"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z" />
              </svg>
              <span>{discordDisplay}</span>
            </a>
          </div>

          <div className="sidebar-divider" />

          <div className="student-card">
            <div className="student-card-title">Thông tin</div>
            <p className="student-name">14 - Lê Công Minh</p>
            <dl className="student-meta">
              <div>
                <dt>MSSV</dt>
                <dd>501250424</dd>
              </div>
              <div>
                <dt>Lớp</dt>
                <dd>CD25CT5</dd>
              </div>
              <div className="student-meta-full">
                <dt>Môn</dt>
                <dd>Ứng dụng web - CD25CT.N3</dd>
              </div>
              <div className="student-meta-full">
                <dt>GV</dt>
                <dd>Trần Thế Bảy</dd>
              </div>
            </dl>
          </div>
        </div>
      </aside>
    </>
  );
});
