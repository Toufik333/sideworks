'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Header from '@/components/Header';
import UniversalProgressBar from '@/components/UniversalProgressBar';
import ConversationCard from '@/components/ConversationCard';
import DoneSection from '@/components/DoneSection';
import BrowseSection from '@/components/BrowseSection';
import AuthModal from '@/components/AuthModal';
import DatabaseAlertModal from '@/components/DatabaseAlertModal';
import conversationsBundle from '@/lib/conversationsData.json';

export default function HomePage() {
  const allConversations = conversationsBundle.items || [];

  // Active view tab: 'deck' | 'done' | 'browse'
  const [activeTab, setActiveTab] = useState('deck');

  // Completed & Send-Again Card IDs
  const [doneCardIds, setDoneCardIds] = useState([]);
  const [sendAgainIds, setSendAgainIds] = useState([]);

  // Active card and navigation history
  const [currentCardId, setCurrentCardId] = useState(allConversations[0]?.id || null);
  const [history, setHistory] = useState([]);

  // User Auth & Session
  const [user, setUser] = useState(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState('saved');

  // Database Connection Status & Alert Modal
  const [dbStatus, setDbStatus] = useState(null);
  const [isDbAlertOpen, setIsDbAlertOpen] = useState(false);

  const saveTimerRef = useRef(null);

  // Initialize session, local progress & DB status on mount
  useEffect(() => {
    // 1. Try restoring auth session from server
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && data?.user) {
          setUser(data.user);
          if (data.progress?.doneCardIds) {
            setDoneCardIds(data.progress.doneCardIds);
          }
          if (data.progress?.sendAgainIds) {
            setSendAgainIds(data.progress.sendAgainIds);
          }
          if (data.progress?.lastActiveCardId) {
            setCurrentCardId(data.progress.lastActiveCardId);
          }
        } else {
          // 2. Fallback to localStorage for guest
          try {
            const localSaved = localStorage.getItem('convopro_progress');
            if (localSaved) {
              const parsed = JSON.parse(localSaved);
              if (Array.isArray(parsed.doneCardIds)) setDoneCardIds(parsed.doneCardIds);
              if (Array.isArray(parsed.sendAgainIds)) setSendAgainIds(parsed.sendAgainIds);
              if (parsed.lastActiveCardId) setCurrentCardId(parsed.lastActiveCardId);
            }
          } catch (e) {
            console.error('Error reading localStorage:', e);
          }
        }
      })
      .catch((err) => {
        console.warn('Session check fallback:', err);
      });

    // 2. Check database connection and IP whitelist status
    fetch('/api/db-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setDbStatus(data);
          // If database is not connected or responding, trigger popup
          if (!data.connected && data.status === 'failed') {
            setIsDbAlertOpen(true);
          }
        }
      })
      .catch((err) => {
        console.warn('DB check error:', err);
      });
  }, []);

  const handleRetryDbConnection = async () => {
    try {
      const res = await fetch('/api/db-status?retry=true');
      const data = await res.json();
      setDbStatus(data);
      return data;
    } catch (err) {
      return { connected: false, message: 'Could not communicate with server.' };
    }
  };

  // Auto-Save progress function
  const triggerAutoSave = useCallback(
    (newDoneIds, newSendAgainIds, newActiveId, newlyDoneId = null) => {
      setSyncStatus('saving');

      // 1. Always persist to localStorage for instant local resiliency
      try {
        localStorage.setItem(
          'convopro_progress',
          JSON.stringify({
            doneCardIds: newDoneIds,
            sendAgainIds: newSendAgainIds,
            lastActiveCardId: newActiveId,
            savedAt: new Date().toISOString(),
          })
        );
      } catch (e) {
        console.error('Local save error:', e);
      }

      // 2. Debounced save to MongoDB backend if logged in
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

      saveTimerRef.current = setTimeout(async () => {
        if (user) {
          try {
            const res = await fetch('/api/progress', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                doneCardIds: newDoneIds,
                sendAgainIds: newSendAgainIds,
                lastActiveCardId: newActiveId,
                newlyDoneCardId: newlyDoneId,
              }),
            });
            const data = await res.json();
            if (res.ok) {
              setSyncStatus('saved');
            } else if (data?.dbDisconnected) {
              setSyncStatus('offline');
              setIsDbAlertOpen(true);
            }
          } catch (err) {
            console.warn('Background sync failed:', err);
            setSyncStatus('offline');
          }
        } else {
          setSyncStatus('saved');
        }
      }, 600);
    },
    [user]
  );

  // Pick next random conversation from available pool
  const pickNextRandomCard = useCallback(
    (excludeDoneIds, currentId) => {
      const pool = allConversations.filter((c) => !excludeDoneIds.includes(c.id));
      if (pool.length === 0) {
        // If all are done, pick any conversation
        return allConversations[0]?.id || null;
      }

      // Filter out current card if multiple cards available
      const candidates = pool.filter((c) => c.id !== currentId);
      const targetPool = candidates.length > 0 ? candidates : pool;

      const randomIndex = Math.floor(Math.random() * targetPool.length);
      return targetPool[randomIndex]?.id || null;
    },
    [allConversations]
  );

  // Handler: "I have Done"
  const handleMarkDone = (cardId) => {
    if (!cardId) return;

    const newDoneIds = Array.from(new Set([...doneCardIds, cardId]));
    setDoneCardIds(newDoneIds);

    // Save previous card in history
    setHistory((prev) => [...prev, cardId]);

    // Pick next random card
    const nextId = pickNextRandomCard(newDoneIds, cardId);
    if (nextId) {
      setCurrentCardId(nextId);
    }

    triggerAutoSave(newDoneIds, sendAgainIds, nextId, cardId);
  };

  // Handler: "Send me again"
  const handleSendAgain = (cardId) => {
    if (!cardId) return;

    const newSendAgainIds = Array.from(new Set([...sendAgainIds, cardId]));
    setSendAgainIds(newSendAgainIds);

    setHistory((prev) => [...prev, cardId]);

    // Pick next random card from uncompleted pool
    const nextId = pickNextRandomCard(doneCardIds, cardId);
    if (nextId) {
      setCurrentCardId(nextId);
    }

    triggerAutoSave(doneCardIds, newSendAgainIds, nextId);
  };

  // Handler: Previous card
  const handlePrevCard = () => {
    if (history.length === 0) return;
    const prevId = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setCurrentCardId(prevId);
  };

  // Handler: Next random card without marking done
  const handleNextCard = () => {
    setHistory((prev) => [...prev, currentCardId]);
    const nextId = pickNextRandomCard(doneCardIds, currentCardId);
    if (nextId) {
      setCurrentCardId(nextId);
      triggerAutoSave(doneCardIds, sendAgainIds, nextId);
    }
  };

  // Handler: Shuffle
  const handleShuffle = () => {
    handleNextCard();
  };

  // Handler: Move back to practice from Done section
  const handleMoveBackToPractice = (cardId) => {
    const newDoneIds = doneCardIds.filter((id) => id !== cardId);
    setDoneCardIds(newDoneIds);
    triggerAutoSave(newDoneIds, sendAgainIds, currentCardId);
  };

  // Handler: Review card in deck
  const handleReviewInDeck = (cardId) => {
    setCurrentCardId(cardId);
    setActiveTab('deck');
  };

  // Handler: Reset all done cards
  const handleResetAll = () => {
    if (window.confirm('Are you sure you want to reset all completed cards back to practice?')) {
      setDoneCardIds([]);
      setSendAgainIds([]);
      triggerAutoSave([], [], currentCardId);
    }
  };

  // Handler: Auth success
  const handleAuthSuccess = (authUser, cloudProgress) => {
    setUser(authUser);
    if (cloudProgress?.doneCardIds?.length) {
      setDoneCardIds(cloudProgress.doneCardIds);
    }
    if (cloudProgress?.sendAgainIds?.length) {
      setSendAgainIds(cloudProgress.sendAgainIds);
    }
  };

  // Handler: Logout
  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {}
    setUser(null);
  };

  // Keyboard Shortcuts: D = Done, S = Send Me Again, ArrowLeft = Prev, ArrowRight = Next
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't trigger if user is typing in an input
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (isAuthModalOpen) return;
      if (activeTab !== 'deck') return;

      if (e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        handleMarkDone(currentCardId);
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        handleSendAgain(currentCardId);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevCard();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextCard();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentCardId, doneCardIds, sendAgainIds, isAuthModalOpen, activeTab, history]);

  // Current active conversation object
  const currentConversation =
    allConversations.find((c) => c.id === currentCardId) || allConversations[0];

  return (
    <>
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        doneCount={doneCardIds.length}
        totalCount={allConversations.length}
        user={user}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
        syncStatus={syncStatus}
        dbStatus={dbStatus}
        onOpenDbModal={() => setIsDbAlertOpen(true)}
      />

      <main className="app-container">
        {/* Universal Progress Bar displayed across practice and done modes */}
        <UniversalProgressBar
          doneCardIds={doneCardIds}
          allConversations={allConversations}
        />

        {/* View 1: Practice Deck */}
        {activeTab === 'deck' && (
          <div className="deck-view-wrapper">
            <ConversationCard
              conversation={currentConversation}
              onMarkDone={handleMarkDone}
              onSendAgain={handleSendAgain}
              onPrev={handlePrevCard}
              onNext={handleNextCard}
              onShuffle={handleShuffle}
              hasPrev={history.length > 0}
              hasNext={allConversations.length > 1}
              isDone={doneCardIds.includes(currentConversation?.id)}
            />
          </div>
        )}

        {/* View 2: Done Section */}
        {activeTab === 'done' && (
          <DoneSection
            doneCardIds={doneCardIds}
            allConversations={allConversations}
            onMoveBackToPractice={handleMoveBackToPractice}
            onReviewInDeck={handleReviewInDeck}
            onResetAll={handleResetAll}
          />
        )}

        {/* View 3: Browse All */}
        {activeTab === 'browse' && (
          <BrowseSection
            allConversations={allConversations}
            doneCardIds={doneCardIds}
            onSelectCard={(id) => {
              setCurrentCardId(id);
              setActiveTab('deck');
            }}
          />
        )}
      </main>

      {/* Login & Register Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        onDbError={() => setIsDbAlertOpen(true)}
        currentGuestProgress={{
          doneCardIds,
          sendAgainIds,
          lastActiveCardId: currentCardId,
        }}
      />

      {/* Database Connection Alert Modal */}
      <DatabaseAlertModal
        isOpen={isDbAlertOpen}
        onClose={() => setIsDbAlertOpen(false)}
        dbStatus={dbStatus}
        onRetryConnection={handleRetryDbConnection}
      />
    </>
  );
}
