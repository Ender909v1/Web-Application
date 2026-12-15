import { memo, useState } from 'react';
import { REPO_NAME, GITHUB_USERNAME } from '../data/fallbackData';
import type { RepoCommit } from '../data/fallbackData';

interface ChangelogSectionProps {
  commits: RepoCommit[];
}

const ITEMS_PER_PAGE = 5;

const COMMIT_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatCommitDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return COMMIT_DATE_FORMATTER.format(date);
}

export const ChangelogSection = memo(function ChangelogSection({
  commits,
}: ChangelogSectionProps) {
  const totalPages = Math.max(1, Math.ceil(commits.length / ITEMS_PER_PAGE));
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');

  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const visibleCommits = commits.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  function goToPage(page: number) {
    const clamped = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(clamped);
    setPageInput(String(clamped));
  }

  function handlePageInputSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const parsed = parseInt(pageInput.trim(), 10);
    if (!Number.isNaN(parsed)) {
      goToPage(parsed);
    } else {
      setPageInput(String(safePage));
    }
  }

  return (
    <section className="changelog-wrapper" aria-label="Web-Application about and changes">
      {/* About Web-Application Card */}
      <div className="gh-card about-card">
        <div className="about-header">
          <div className="about-title-row">
            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.249.249 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z" />
            </svg>
            <span className="repo-breadcrumb">
              {GITHUB_USERNAME} / <strong>{REPO_NAME}</strong>
            </span>
            <span className="public-badge">Public</span>
          </div>
          <a
            href={`https://github.com/${GITHUB_USERNAME}/${REPO_NAME}`}
            target="_blank"
            rel="noreferrer"
            className="repo-ext-link"
          >
            Open on GitHub ↗
          </a>
        </div>

        <p className="about-desc">
          Coursework hub for <strong>Ứng dụng Web</strong> — showcasing interactive React &amp; Vite
          practice labs deployed automatically with GitHub Actions &amp; GitHub Pages.
        </p>

        <div className="tech-pills">
          <span className="tech-pill">
            <span className="lang-dot lang-ts" /> TypeScript
          </span>
          <span className="tech-pill">
            <span className="lang-dot lang-react" /> React 19
          </span>
          <span className="tech-pill">
            <span className="lang-dot lang-vite" /> Vite
          </span>
          <span className="tech-pill">
            <span className="lang-dot lang-gh" /> GitHub Pages
          </span>
        </div>
      </div>

      {/* Web-Application changed Card */}
      <div className="gh-card changes-card">
        <div className="changes-header">
          <div className="changes-title-group">
            <svg viewBox="0 0 16 16" width="17" height="17" fill="currentColor" aria-hidden="true">
              <path d="M11.93 8.5a4.002 4.002 0 0 1-7.86 0H.75a.75.75 0 0 1 0-1.5h3.32a4.002 4.002 0 0 1 7.86 0h3.32a.75.75 0 0 1 0 1.5Zm-1.43-.75a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0Z" />
            </svg>
            <h2 className="section-heading">Web-Application changed</h2>
            <span className="count-badge">{commits.length} commits</span>
          </div>
          <span className="repo-only-note">Only changes in {REPO_NAME}</span>
        </div>

        <ul key={safePage} className="commit-timeline">
          {visibleCommits.map((commit, idx) => (
            <li
              key={commit.sha}
              className="commit-item"
              style={{ animationDelay: `${idx * 45}ms` }}
            >
              <div className="commit-rail" aria-hidden="true">
                <span className="commit-dot" />
              </div>

              <div className="commit-main">
                <a
                  href={commit.htmlUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="commit-message"
                >
                  {commit.message}
                </a>
                <div className="commit-meta">
                  <span className="commit-author">{commit.author}</span>
                  <span>committed on {formatCommitDate(commit.date)}</span>
                </div>
              </div>

              <a
                href={commit.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="commit-sha"
                title={`View commit ${commit.sha}`}
              >
                {commit.shortSha}
              </a>
            </li>
          ))}
        </ul>

        {/* Pagination Footer */}
        <div className="pagination-bar" role="navigation" aria-label="Changelog pagination">
          <button
            type="button"
            className="page-btn"
            onClick={() => goToPage(safePage - 1)}
            disabled={safePage <= 1}
          >
            ← Previous
          </button>

          <form className="page-jump-form" onSubmit={handlePageInputSubmit}>
            <label htmlFor="page-number-input" className="page-jump-label">
              Page
            </label>
            <input
              id="page-number-input"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value.replace(/[^0-9]/g, ''))}
              onBlur={() => handlePageInputSubmit()}
              className="page-number-input"
              aria-label="Current page number"
            />
            <span className="page-jump-total">of {totalPages}</span>
          </form>

          <button
            type="button"
            className="page-btn"
            onClick={() => goToPage(safePage + 1)}
            disabled={safePage >= totalPages}
          >
            Next →
          </button>
        </div>
      </div>
    </section>
  );
});
