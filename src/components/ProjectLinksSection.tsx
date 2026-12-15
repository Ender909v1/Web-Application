import { memo, useState } from 'react';
import { PROJECT_APPS } from '../data/fallbackData';

const LINKS_PER_PAGE = 4;

export const ProjectLinksSection = memo(function ProjectLinksSection() {
  const totalPages = Math.max(1, Math.ceil(PROJECT_APPS.length / LINKS_PER_PAGE));
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');

  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * LINKS_PER_PAGE;
  const visibleLinks = PROJECT_APPS.slice(startIndex, startIndex + LINKS_PER_PAGE);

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
    <section className="gh-card links-card" aria-label="Project links">
      <div className="links-header">
        <div className="changes-title-group">
          <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
            <path d="M7.775 3.275a.75.75 0 0 0 1.06 1.06l1.25-1.25a2 2 0 1 1 2.83 2.83l-2.5 2.5a2 2 0 0 1-2.83 0 .75.75 0 0 0-1.06 1.06 3.5 3.5 0 0 0 4.95 0l2.5-2.5a3.5 3.5 0 0 0-4.95-4.95l-1.25 1.25Zm-4.69 9.64a2 2 0 0 1 0-2.83l2.5-2.5a2 2 0 0 1 2.83 0 .75.75 0 0 0 1.06-1.06 3.5 3.5 0 0 0-4.95 0l-2.5 2.5a3.5 3.5 0 0 0 4.95 4.95l1.25-1.25a.75.75 0 0 0-1.06-1.06l-1.25 1.25a2 2 0 0 1-2.83 0Z" />
          </svg>
          <h2 className="section-heading">Project Links</h2>
          <span className="count-badge">{PROJECT_APPS.length} pages</span>
        </div>
        <span className="repo-only-note">Quick access to deployed pages</span>
      </div>

      <div key={safePage} className="project-links-grid project-links-animated">
        {visibleLinks.map((app, idx) => (
          <a
            key={app.href}
            href={app.href}
            className="project-app-card"
            style={{ animationDelay: `${idx * 45}ms` }}
          >
            <div className="project-app-top">
              <span className="project-app-name">{app.name}</span>
              <span className="project-app-tag">{app.tag}</span>
            </div>
            <p className="project-app-desc">{app.description}</p>
            <span className="project-app-cta">Open page →</span>
          </a>
        ))}
      </div>

      <div className="pagination-bar" role="navigation" aria-label="Project links pagination">
        <button
          type="button"
          className="page-btn"
          onClick={() => goToPage(safePage - 1)}
          disabled={safePage <= 1}
        >
          ← Previous
        </button>

        <form className="page-jump-form" onSubmit={handlePageInputSubmit}>
          <label htmlFor="links-page-input" className="page-jump-label">
            Page
          </label>
          <input
            id="links-page-input"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={pageInput}
            onChange={(e) => setPageInput(e.target.value.replace(/[^0-9]/g, ''))}
            onBlur={() => handlePageInputSubmit()}
            className="page-number-input"
            aria-label="Project links current page number"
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
    </section>
  );
});
