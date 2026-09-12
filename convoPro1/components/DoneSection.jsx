'use client';

import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, Search, Eye, ArrowLeft, Trash2 } from 'lucide-react';

export default function DoneSection({
  doneCardIds = [],
  allConversations = [],
  onMoveBackToPractice,
  onReviewInDeck,
  onResetAll,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Filter completed conversations
  const doneConversations = allConversations.filter((c) => doneCardIds.includes(c.id));

  const filtered = doneConversations.filter((c) => {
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
      {/* Header Info */}
      <div className="done-header-card">
        <div className="done-heading-group">
          <h2>
            <CheckCircle2 size={24} color="var(--accent-done)" />
            <span>Completed Conversations ({doneConversations.length})</span>
          </h2>
          <p className="done-subtitle">
            All conversation cards you marked as "Done". You can review them anytime or move them back to your practice deck.
          </p>
        </div>

        {doneConversations.length > 0 && (
          <button
            className="btn-move-back"
            style={{ color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.3)', background: 'rgba(239, 68, 68, 0.1)' }}
            onClick={onResetAll}
            title="Reset all completed cards"
          >
            <Trash2 size={14} />
            <span>Reset All Done</span>
          </button>
        )}
      </div>

      {/* Search & Filter Bar */}
      {doneConversations.length > 0 && (
        <div className="browse-controls-row">
          <div className="search-input-wrapper">
            <Search size={16} />
            <input
              type="text"
              className="search-input"
              placeholder="Search completed dialogues or speakers..."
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
                  ? 'All Done'
                  : cat === 'everyday_life'
                  ? 'Everyday Life'
                  : cat === 'basic_phrases'
                  ? 'Basic Phrases'
                  : cat.charAt(0).toUpperCase() + cat.slice(1)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Grid of Completed Cards */}
      {filtered.length > 0 ? (
        <div className="done-grid">
          {filtered.map((item) => (
            <div key={item.id} className="done-card-item" id={`done-item-${item.id}`}>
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
                  <div className="done-check-badge" title="Mastered / Completed">
                    <CheckCircle2 size={16} />
                  </div>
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
                <button
                  className="btn-move-back"
                  onClick={() => onMoveBackToPractice(item.id)}
                  title="Move back to Practice Deck"
                >
                  <RotateCcw size={13} />
                  <span>Move back to Practice</span>
                </button>

                <button
                  className="btn-review-convo"
                  onClick={() => onReviewInDeck(item.id)}
                  title="Open in Practice Deck to review"
                >
                  <Eye size={13} />
                  <span>Review Card</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state-box">
          <div className="empty-state-icon">
            <CheckCircle2 size={28} />
          </div>
          <h3>
            {doneConversations.length === 0
              ? 'No conversations completed yet'
              : 'No matching completed conversations found'}
          </h3>
          <p>
            {doneConversations.length === 0
              ? 'When practicing conversations in the deck, click "I have Done" to send them here and track your spoken English mastery!'
              : 'Try changing your search query or category filter.'}
          </p>
        </div>
      )}
    </div>
  );
}
