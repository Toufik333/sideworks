'use client';

import React, { useState } from 'react';
import { Search, CheckCircle2, Circle, ArrowRight, BookOpen } from 'lucide-react';

export default function BrowseSection({
  allConversations = [],
  doneCardIds = [],
  onSelectCard,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const filtered = allConversations.filter((c) => {
    const matchesCategory =
      selectedCategory === 'all' ||
      c.category_slug === selectedCategory ||
      c.category === selectedCategory;

    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !searchTerm ||
      c.title?.toLowerCase().includes(q) ||
      c.category?.toLowerCase().includes(q) ||
      c.speakers?.some((s) => s.toLowerCase().includes(q));

    return matchesCategory && matchesSearch;
  });

  return (
    <div className="done-section-wrapper">
      <div className="done-header-card">
        <div className="done-heading-group">
          <h2>Browse All Conversations ({allConversations.length})</h2>
          <p className="done-subtitle">
            Explore the complete Workbook curriculum. Click on any dialogue card to start practicing immediately.
          </p>
        </div>
      </div>

      <div className="browse-controls-row">
        <div className="search-input-wrapper">
          <Search size={16} />
          <input
            type="text"
            className="search-input"
            placeholder="Search all 35 dialogues by title, topic, or speaker..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filter-pills-group">
          {['all', 'travel', 'business', 'everyday_life', 'basic_phrases'].map((cat) => (
            <button
              key={cat}
              className={`filter-pill ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat === 'all'
                ? 'All Categories'
                : cat === 'everyday_life'
                ? 'Everyday Life'
                : cat === 'basic_phrases'
                ? 'Basic Phrases'
                : cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="done-grid">
        {filtered.map((item) => {
          const isDone = doneCardIds.includes(item.id);

          return (
            <div
              key={item.id}
              className="done-card-item"
              style={{ cursor: 'pointer' }}
              onClick={() => onSelectCard(item.id)}
            >
              <div>
                <div className="done-card-top">
                  <span
                    className="card-category-tag"
                    style={{
                      fontSize: '0.7rem',
                      padding: '0.15rem 0.55rem',
                      background: 'rgba(255,255,255,0.06)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {item.category} • Page {item.book_page || 1}
                  </span>

                  {isDone ? (
                    <div className="done-check-badge" title="Completed">
                      <CheckCircle2 size={16} color="var(--accent-done)" />
                    </div>
                  ) : (
                    <div
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--text-muted)',
                      }}
                      title="Left to practice"
                    >
                      <Circle size={15} />
                    </div>
                  )}
                </div>

                <h3 className="done-card-title" style={{ marginTop: '0.65rem' }}>
                  {item.title}
                </h3>

                {item.speakers && (
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                    Speakers: {item.speakers.join(', ')}
                  </p>
                )}
              </div>

              <div className="done-card-actions">
                <span
                  style={{
                    fontSize: '0.78rem',
                    color: isDone ? 'var(--accent-done)' : 'var(--accent-amber)',
                    fontWeight: 600,
                  }}
                >
                  {isDone ? '✓ Completed' : '○ In Practice Deck'}
                </span>

                <button className="btn-review-convo" onClick={() => onSelectCard(item.id)}>
                  <span>Practice Card</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
