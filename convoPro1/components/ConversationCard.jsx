'use client';

import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  Volume2,
  VolumeX,
  UserCheck,
  RotateCw,
  Check,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  BookOpen,
} from 'lucide-react';

export default function ConversationCard({
  conversation,
  onMarkDone,
  onSendAgain,
  onPrev,
  onNext,
  onShuffle,
  hasPrev = false,
  hasNext = true,
  isDone = false,
}) {
  const [protagonistMode, setProtagonistMode] = useState('story'); // 'story' (Alex) or 'action' (Maria)
  const [isRoleplayMode, setIsRoleplayMode] = useState(false); // hides protagonist lines
  const [revealedTurns, setRevealedTurns] = useState({});
  const [speakingTurnIndex, setSpeakingTurnIndex] = useState(null);
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [animationClass, setAnimationClass] = useState('card-animating-in');

  const speechTimeoutRef = useRef(null);

  // Reset states when conversation changes
  useEffect(() => {
    setRevealedTurns({});
    setSpeakingTurnIndex(null);
    setIsPlayingAll(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setAnimationClass('card-animating-in');
    const timer = setTimeout(() => setAnimationClass(''), 400);
    return () => clearTimeout(timer);
  }, [conversation?.id]);

  // Clean up speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (speechTimeoutRef.current) clearTimeout(speechTimeoutRef.current);
    };
  }, []);

  if (!conversation) {
    return null;
  }

  const isBasicPhrases = conversation.type === 'basic_phrases';
  const dialogueTrack = protagonistMode === 'action' ? conversation.action : conversation.story;
  const turns = dialogueTrack?.turns || [];
  const protagonistName = dialogueTrack?.protagonist || 'Alex';

  // Category styles
  const categoryColors = {
    travel: { text: 'var(--cat-travel)', bg: 'rgba(56, 189, 248, 0.15)', border: 'rgba(56, 189, 248, 0.3)' },
    business: { text: 'var(--cat-business)', bg: 'rgba(129, 140, 248, 0.15)', border: 'rgba(129, 140, 248, 0.3)' },
    everyday_life: { text: 'var(--cat-everyday)', bg: 'rgba(52, 211, 153, 0.15)', border: 'rgba(52, 211, 153, 0.3)' },
    basic_phrases: { text: 'var(--cat-basics)', bg: 'rgba(244, 114, 182, 0.15)', border: 'rgba(244, 114, 182, 0.3)' },
  };
  const catStyle = categoryColors[conversation.category_slug] || categoryColors.everyday_life;

  // Audio Speech Synthesis
  const playSpeech = (text, index = null, onEnd = null) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      alert('Speech synthesis is not supported in this browser.');
      return;
    }

    window.speechSynthesis.cancel();
    setSpeakingTurnIndex(index);

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.95; // Natural spoken pace

    utterance.onend = () => {
      setSpeakingTurnIndex(null);
      if (onEnd) onEnd();
    };

    utterance.onerror = () => {
      setSpeakingTurnIndex(null);
      if (onEnd) onEnd();
    };

    window.speechSynthesis.speak(utterance);
  };

  const handlePlayAll = () => {
    if (isPlayingAll) {
      window.speechSynthesis.cancel();
      setIsPlayingAll(false);
      setSpeakingTurnIndex(null);
      return;
    }

    if (!turns.length) return;

    setIsPlayingAll(true);
    let currentIndex = 0;

    const speakNextTurn = () => {
      if (currentIndex >= turns.length) {
        setIsPlayingAll(false);
        setSpeakingTurnIndex(null);
        return;
      }

      const turn = turns[currentIndex];
      setSpeakingTurnIndex(currentIndex);

      playSpeech(turn.text, currentIndex, () => {
        currentIndex += 1;
        speechTimeoutRef.current = setTimeout(speakNextTurn, 350);
      });
    };

    speakNextTurn();
  };

  const toggleRevealTurn = (idx) => {
    setRevealedTurns((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  // Trigger celebratory confetti on Done
  const handleDoneClick = () => {
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#10b981', '#6366f1', '#34d399', '#f59e0b'],
      });
    } catch (e) {
      // Confetti fallback
    }

    setAnimationClass('card-animating-done');
    setTimeout(() => {
      onMarkDone(conversation.id);
    }, 280);
  };

  const handleSendAgainClick = () => {
    setAnimationClass('card-animating-sendagain');
    setTimeout(() => {
      onSendAgain(conversation.id);
    }, 280);
  };

  return (
    <div className={`card-container ${animationClass}`} id={`convo-card-${conversation.id}`}>
      {/* Card Header Bar */}
      <div className="card-header-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span
            className="card-category-tag"
            style={{
              color: catStyle.text,
              backgroundColor: catStyle.bg,
              border: `1px solid ${catStyle.border}`,
            }}
          >
            {conversation.category}
          </span>
          <span className="card-meta-pill">
            <BookOpen size={12} style={{ display: 'inline', marginRight: '4px' }} />
            Workbook Page {conversation.book_page || 1}
          </span>
        </div>

        <div className="speakers-badges">
          {conversation.speakers?.map((s) => (
            <span key={s} className="speaker-pill">
              {s}
            </span>
          ))}
        </div>
      </div>

      {/* Title Row */}
      <div className="card-title-row">
        <h1 className="card-title">{conversation.title}</h1>

        {/* Story / Action Protagonist Switcher (for Dialogues) */}
        {!isBasicPhrases && conversation.action && (
          <div className="protagonist-toggle-group" title="Switch perspective tracks from the curriculum">
            <button
              className={`protag-btn ${protagonistMode === 'story' ? 'active' : ''}`}
              onClick={() => setProtagonistMode('story')}
            >
              <UserCheck size={14} />
              <span>Alex (Story)</span>
            </button>
            <button
              className={`protag-btn ${protagonistMode === 'action' ? 'active' : ''}`}
              onClick={() => setProtagonistMode('action')}
            >
              <UserCheck size={14} />
              <span>Maria (Action)</span>
            </button>
          </div>
        )}
      </div>

      {/* Auxiliary Learning Tools Bar */}
      <div className="card-tools-bar">
        <div className="card-aux-tools">
          <button
            id="play-all-btn"
            className={`tool-btn ${isPlayingAll ? 'active' : ''}`}
            onClick={handlePlayAll}
            title="Listen to full dialogue pronounced automatically"
          >
            {isPlayingAll ? <VolumeX size={15} color="#38bdf8" /> : <Volume2 size={15} />}
            <span>{isPlayingAll ? 'Stop Audio' : 'Play Full Dialogue'}</span>
          </button>

          {!isBasicPhrases && (
            <button
              id="roleplay-toggle-btn"
              className={`tool-btn ${isRoleplayMode ? 'active' : ''}`}
              onClick={() => setIsRoleplayMode(!isRoleplayMode)}
              title="Hide protagonist lines to practice speaking them aloud yourself"
            >
              {isRoleplayMode ? <EyeOff size={15} /> : <Eye size={15} />}
              <span>{isRoleplayMode ? 'Roleplay: Active (Tap to reveal)' : 'Roleplay Practice'}</span>
            </button>
          )}
        </div>

        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {isBasicPhrases
            ? `${conversation.phrase_count || 20} Curated Phrases`
            : `${turns.length} Conversational Turns`}
        </span>
      </div>

      {/* Dialogue Turns or Basic Phrases */}
      <div className="dialogue-body">
        {isBasicPhrases ? (
          <div className="phrases-container">
            {conversation.sections?.map((sec, sIdx) => (
              <div key={sIdx} className="phrases-section">
                <div className="phrases-subheading">{sec.subheading}</div>
                <div className="phrases-grid">
                  {sec.phrases?.map((phrase, pIdx) => (
                    <div key={pIdx} className="phrase-item-card">
                      <span>{phrase}</span>
                      <button
                        className="turn-audio-btn"
                        onClick={() => playSpeech(phrase, `phrase-${sIdx}-${pIdx}`)}
                        title="Listen to pronunciation"
                      >
                        <Volume2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          turns.map((turn, idx) => {
            const isProtagonist =
              turn.speaker === protagonistName || turn.speaker === 'Alex' || turn.speaker === 'Maria';
            const isSpeaking = speakingTurnIndex === idx;
            const isHidden = isRoleplayMode && isProtagonist && !revealedTurns[idx];

            return (
              <div
                key={idx}
                className={`dialogue-turn ${
                  isProtagonist ? 'protagonist' : 'interlocutor'
                } ${isSpeaking ? 'speaking' : ''}`}
              >
                <div className="turn-speaker-label">
                  <span>{turn.speaker}</span>
                  {isProtagonist && (
                    <span style={{ color: '#818cf8', fontSize: '0.68rem', fontWeight: 600 }}>
                      (You)
                    </span>
                  )}
                </div>

                <div className="turn-bubble">
                  <span
                    className={isHidden ? 'turn-text-hidden' : ''}
                    onClick={() => isHidden && toggleRevealTurn(idx)}
                    title={isHidden ? 'Click to reveal hidden line' : ''}
                  >
                    {turn.text}
                  </span>

                  <button
                    className="turn-audio-btn"
                    onClick={() => playSpeech(turn.text, idx)}
                    title="Play pronunciation for this line"
                  >
                    <Volume2 size={16} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Card Action Footer with Primary Done & Send Me Again Buttons */}
      <div className="card-action-footer">
        {/* Previous, Shuffle, Next controls */}
        <div className="deck-nav-subgroup">
          <button
            id="prev-card-btn"
            className="icon-circle-btn"
            onClick={onPrev}
            disabled={!hasPrev}
            title="Previous conversation card"
          >
            <ChevronLeft size={20} />
          </button>

          <button
            id="shuffle-card-btn"
            className="icon-circle-btn"
            onClick={onShuffle}
            title="Random shuffle card"
          >
            <Shuffle size={18} />
          </button>

          <button
            id="next-card-btn"
            className="icon-circle-btn"
            onClick={onNext}
            disabled={!hasNext}
            title="Next conversation card"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {/* PRIMARY ACTION BUTTONS: Send Me Again & I Have Done */}
        <div className="main-action-buttons">
          <button
            id="btn-send-again"
            className="btn-send-again"
            onClick={handleSendAgainClick}
            title="Keep this card in your practice pool. It will appear again randomly in the future."
          >
            <RotateCw size={18} />
            <span>Send me again</span>
            <span className="kbd-hint">S</span>
          </button>

          <button
            id="btn-have-done"
            className="btn-have-done"
            onClick={handleDoneClick}
            title="Mark this conversation as completed. It will be sent to the Done section."
          >
            <Check size={20} />
            <span>I have Done</span>
            <span className="kbd-hint">D</span>
          </button>
        </div>
      </div>
    </div>
  );
}
