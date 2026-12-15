import { useMemo, useState } from 'react';
import type { ContributionDay } from '../data/fallbackData';

interface ContributionGraphProps {
  contributions: ContributionDay[];
  totalLastYear: number;
  username: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

export function ContributionGraph({
  contributions,
  totalLastYear,
  username,
}: ContributionGraphProps) {
  const [hovered, setHovered] = useState<ContributionDay | null>(null);

  const { weeks, monthLabels } = useMemo(() => {
    if (contributions.length === 0) {
      return { weeks: [] as (ContributionDay | null)[][], monthLabels: [] as { label: string; col: number }[] };
    }

    const firstDate = new Date(contributions[0].date + 'T00:00:00');
    const startPad = firstDate.getDay(); // 0 (Sun) - 6 (Sat)
    const padded: (ContributionDay | null)[] = [
      ...Array<null>(startPad).fill(null),
      ...contributions,
    ];

    const groupedWeeks: (ContributionDay | null)[][] = [];
    for (let i = 0; i < padded.length; i += 7) {
      const slice = padded.slice(i, i + 7);
      while (slice.length < 7) slice.push(null);
      groupedWeeks.push(slice);
    }

    const labels: { label: string; col: number }[] = [];
    let lastMonth = -1;
    groupedWeeks.forEach((week, colIndex) => {
      const firstReal = week.find((d) => d !== null);
      if (!firstReal) return;
      const month = Number(firstReal.date.split('-')[1]) - 1;
      if (month !== lastMonth) {
        if (labels.length === 0 || colIndex - labels[labels.length - 1].col >= 3) {
          labels.push({ label: MONTHS[month], col: colIndex });
          lastMonth = month;
        }
      }
    });

    return { weeks: groupedWeeks, monthLabels: labels };
  }, [contributions]);

  return (
    <section className="gh-card contribution-card" aria-label="GitHub contributions">
      <div className="contribution-header">
        <div>
          <h2 className="section-heading">
            <span className="contrib-total">{totalLastYear.toLocaleString()}</span>{' '}
            contributions in the last year
          </h2>
          <p className="section-subtext">
            All public repositories on GitHub · @{username}
          </p>
        </div>

        <div className="contrib-tooltip-pill" aria-live="polite">
          {hovered ? (
            <>
              <strong>
                {hovered.count === 0
                  ? 'No contributions'
                  : `${hovered.count} contribution${hovered.count > 1 ? 's' : ''}`}
              </strong>{' '}
              on {formatDate(hovered.date)}
            </>
          ) : (
            <span>Hover a square to inspect daily activity</span>
          )}
        </div>
      </div>

      <div className="contrib-scroll-wrap">
        <div className="contrib-grid-shell">
          <div className="contrib-months" style={{ gridTemplateColumns: `repeat(${weeks.length}, 11px)` }}>
            {monthLabels.map((m) => (
              <span
                key={`${m.label}-${m.col}`}
                className="contrib-month-label"
                style={{ gridColumnStart: m.col + 1 }}
              >
                {m.label}
              </span>
            ))}
          </div>

          <div className="contrib-body">
            <div className="contrib-weekdays" aria-hidden="true">
              <span />
              <span>Mon</span>
              <span />
              <span>Wed</span>
              <span />
              <span>Fri</span>
              <span />
            </div>

            <div className="contrib-weeks">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="contrib-week-col">
                  {week.map((day, dIdx) =>
                    day ? (
                      <button
                        key={day.date}
                        type="button"
                        className={`contrib-cell level-${day.level}`}
                        onMouseEnter={() => setHovered(day)}
                        onFocus={() => setHovered(day)}
                        onMouseLeave={() => setHovered(null)}
                        aria-label={`${day.count} contributions on ${formatDate(day.date)}`}
                      />
                    ) : (
                      <span key={`empty-${wIdx}-${dIdx}`} className="contrib-cell contrib-cell--empty" />
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="contrib-footer">
        <a
          href={`https://github.com/${username}`}
          target="_blank"
          rel="noreferrer"
          className="contrib-source-link"
        >
          Live GitHub activity across all repos
        </a>
        <div className="contrib-legend" aria-label="Contribution intensity legend">
          <span>Less</span>
          <span className="contrib-cell level-0" />
          <span className="contrib-cell level-1" />
          <span className="contrib-cell level-2" />
          <span className="contrib-cell level-3" />
          <span className="contrib-cell level-4" />
          <span>More</span>
        </div>
      </div>
    </section>
  );
}
