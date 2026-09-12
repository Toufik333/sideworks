'use client';

import React from 'react';
import { Award, CheckCircle2, RotateCcw, Layers } from 'lucide-react';

export default function UniversalProgressBar({ doneCardIds = [], allConversations = [] }) {
  const totalCount = allConversations.length || 35;
  const doneCount = doneCardIds.length;
  const remainingCount = Math.max(0, totalCount - doneCount);
  const percentage = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  // Compute category progress
  const categories = {
    travel: { label: 'Travel', color: 'var(--cat-travel)', total: 0, done: 0 },
    business: { label: 'Business', color: 'var(--cat-business)', total: 0, done: 0 },
    everyday_life: { label: 'Everyday Life', color: 'var(--cat-everyday)', total: 0, done: 0 },
    basic_phrases: { label: 'Basic Phrases', color: 'var(--cat-basics)', total: 0, done: 0 },
  };

  allConversations.forEach((item) => {
    const slug = item.category_slug || 'everyday_life';
    if (categories[slug]) {
      categories[slug].total += 1;
      if (doneCardIds.includes(item.id)) {
        categories[slug].done += 1;
      }
    }
  });

  return (
    <div className="universal-progress-card" role="region" aria-label="Universal Progress Bar">
      <div className="progress-header">
        <div className="progress-title-group">
          <Award size={22} color="#34d399" />
          <h2 className="progress-title">Universal Practice Progress</h2>
          <span className="progress-percentage-pill" id="progress-percentage-text">
            {percentage}% Completed
          </span>
        </div>

        <div className="progress-stats-group">
          <div className="stat-item completed" title="Conversations marked as completed">
            <CheckCircle2 size={16} color="var(--accent-done)" />
            <span>Completed: <strong>{doneCount}</strong></span>
          </div>

          <div className="stat-item remaining" title="Conversations left to practice">
            <RotateCcw size={16} color="var(--accent-amber)" />
            <span>Left to Practice: <strong>{remainingCount}</strong></span>
          </div>

          <div className="stat-item" title="Total conversation cards in curriculum">
            <Layers size={16} color="var(--text-muted)" />
            <span>Total: <strong>{totalCount}</strong></span>
          </div>
        </div>
      </div>

      <div className="progress-track-wrapper" title={`${percentage}% Completed`}>
        <div
          className="progress-fill"
          style={{ width: `${Math.max(percentage, 1)}%` }}
          role="progressbar"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>

      <div className="progress-categories-row">
        {Object.entries(categories).map(([key, cat]) => {
          const catPercent = cat.total > 0 ? Math.round((cat.done / cat.total) * 100) : 0;
          return (
            <div key={key} className="cat-chip" title={`${cat.label}: ${cat.done} of ${cat.total} completed (${catPercent}%)`}>
              <span className="cat-indicator" style={{ backgroundColor: cat.color }} />
              <span>{cat.label}:</span>
              <strong>{cat.done}/{cat.total}</strong>
            </div>
          );
        })}
      </div>
    </div>
  );
}
