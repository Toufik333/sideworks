import conversationsBundle from './conversationsData.json';

export const allConversations = conversationsBundle.items || [];
export const metadata = conversationsBundle.metadata || {};

/**
 * Returns all conversations, optionally filtered by category
 */
export function getConversations(category = null) {
  if (!category || category === 'all') {
    return allConversations;
  }
  return allConversations.filter(
    (c) => c.category_slug === category || c.category === category
  );
}

/**
 * Find single conversation by id
 */
export function getConversationById(id) {
  return allConversations.find((c) => c.id === id) || null;
}

/**
 * Get distinct categories with counts
 */
export function getCategorySummary() {
  const categories = {
    all: { name: 'All Conversations', slug: 'all', count: allConversations.length },
    basic_phrases: { name: 'Basic Phrases', slug: 'basic_phrases', count: 0 },
    travel: { name: 'Travel', slug: 'travel', count: 0 },
    business: { name: 'Business', slug: 'business', count: 0 },
    everyday_life: { name: 'Everyday Life', slug: 'everyday_life', count: 0 },
  };

  for (const item of allConversations) {
    const slug = item.category_slug || 'everyday_life';
    if (categories[slug]) {
      categories[slug].count += 1;
    }
  }

  return categories;
}

/**
 * Pick a random conversation card that is NOT in excludeIds.
 * If all are excluded, picks any random conversation.
 */
export function getRandomConversation(excludeIds = [], category = 'all') {
  let pool = getConversations(category);
  let available = pool.filter((c) => !excludeIds.includes(c.id));

  if (available.length === 0) {
    // If all completed, can pick from entire category pool
    available = pool;
  }

  if (available.length === 0) {
    return allConversations[0] || null;
  }

  const randomIndex = Math.floor(Math.random() * available.length);
  return available[randomIndex];
}
