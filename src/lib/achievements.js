// Badge rules, derived purely from progress (itself derived purely from
// localStorage) — no separate "earned badges" storage to drift out of sync.
//
// A few requested badges turned out to duplicate ones already here under a
// different name ("Perfect Form" = the existing 95%+ badge, "Polyglot
// Hands" = the existing "practice every word" badge, "Week Warrior" = the
// existing 7-day-streak badge) — same condition, so rather than ship two
// badges that always unlock together, the existing ones were renamed to the
// newer wording and not duplicated. Everything else below is new.
//
// Like coachingSignals.js, this file returns i18next KEYS (labelKey/
// descriptionKey), never literal text — translation happens where a badge
// is rendered (BadgeGrid.jsx, BadgeUnlockToast.jsx), via useTranslation().

function localHour(date) {
  return date.getHours()
}

/** True if `attempts` (any order) contains 5 consecutive-in-time attempts all scoring > 0.7. */
function hasConsistentRun(attempts, minLength = 5, threshold = 0.7) {
  const sorted = [...attempts].sort((a, b) => a.timestamp - b.timestamp)
  let run = 0
  for (const a of sorted) {
    run = a.score > threshold ? run + 1 : 0
    if (run >= minLength) return true
  }
  return false
}

/** True if any attempt's score for a word beat that word's *prior* running-best by >= margin. */
function hasComeback(attempts, margin = 0.2) {
  const byWord = new Map()
  const sorted = [...attempts].sort((a, b) => a.timestamp - b.timestamp)
  for (const a of sorted) {
    const priorBest = byWord.get(a.word)
    if (priorBest != null && a.score - priorBest >= margin) return true
    byWord.set(a.word, Math.max(priorBest ?? -Infinity, a.score))
  }
  return false
}

export function computeBadges(progress, totalWordCount) {
  const attempts = progress.attempts ?? []

  const badges = [
    {
      id: 'first_steps',
      icon: '🎬',
      labelKey: 'achievements.badges.first_steps.label',
      descriptionKey: 'achievements.badges.first_steps.description',
      achieved: progress.totalAttempts >= 1,
    },
    {
      id: 'warmed_up',
      icon: '🔥',
      labelKey: 'achievements.badges.warmed_up.label',
      descriptionKey: 'achievements.badges.warmed_up.description',
      achieved: progress.totalAttempts >= 10,
    },
    {
      id: 'dedicated',
      icon: '🏋️',
      labelKey: 'achievements.badges.dedicated.label',
      descriptionKey: 'achievements.badges.dedicated.description',
      achieved: progress.totalAttempts >= 50,
    },
    {
      id: 'century',
      icon: '💯',
      labelKey: 'achievements.badges.century.label',
      descriptionKey: 'achievements.badges.century.description',
      achieved: progress.totalAttempts >= 100,
    },
    {
      id: 'word_explorer',
      icon: '🗺️',
      labelKey: 'achievements.badges.word_explorer.label',
      descriptionKey: 'achievements.badges.word_explorer.description',
      descriptionParams: { count: totalWordCount },
      achieved: progress.signsLearned >= totalWordCount && totalWordCount > 0,
    },
    {
      id: 'perfect_sign',
      icon: '💎',
      labelKey: 'achievements.badges.perfect_sign.label',
      descriptionKey: 'achievements.badges.perfect_sign.description',
      achieved: progress.bestScore >= 0.95,
    },
    {
      id: 'flawless_five',
      icon: '🌟',
      labelKey: 'achievements.badges.flawless_five.label',
      descriptionKey: 'achievements.badges.flawless_five.description',
      achieved: Object.values(progress.bestPerWord ?? {}).filter((v) => v >= 0.9).length >= 5,
    },
    {
      id: 'high_achiever',
      icon: '⭐',
      labelKey: 'achievements.badges.high_achiever.label',
      descriptionKey: 'achievements.badges.high_achiever.description',
      achieved: progress.totalAttempts >= 5 && progress.avgScore >= 0.8,
    },
    {
      id: 'consistent',
      icon: '📈',
      labelKey: 'achievements.badges.consistent.label',
      descriptionKey: 'achievements.badges.consistent.description',
      achieved: hasConsistentRun(attempts),
    },
    {
      id: 'speed_demon',
      icon: '⚡',
      labelKey: 'achievements.badges.speed_demon.label',
      descriptionKey: 'achievements.badges.speed_demon.description',
      achieved: attempts.some((a) => (a.signals?.speed ?? 0) >= 0.9),
    },
    {
      id: 'steady_hands',
      icon: '🖐️',
      labelKey: 'achievements.badges.steady_hands.label',
      descriptionKey: 'achievements.badges.steady_hands.description',
      achieved: attempts.some((a) => (a.signals?.orientation ?? 0) >= 0.9),
    },
    {
      id: 'comeback',
      icon: '📊',
      labelKey: 'achievements.badges.comeback.label',
      descriptionKey: 'achievements.badges.comeback.description',
      achieved: hasComeback(attempts),
    },
    {
      id: 'early_bird',
      icon: '🌅',
      labelKey: 'achievements.badges.early_bird.label',
      descriptionKey: 'achievements.badges.early_bird.description',
      achieved: attempts.some((a) => localHour(a.timestamp) < 9),
    },
    {
      id: 'streak_3',
      icon: '📆',
      labelKey: 'achievements.badges.streak_3.label',
      descriptionKey: 'achievements.badges.streak_3.description',
      achieved: progress.streak >= 3,
    },
    {
      id: 'streak_7',
      icon: '🏆',
      labelKey: 'achievements.badges.streak_7.label',
      descriptionKey: 'achievements.badges.streak_7.description',
      achieved: progress.streak >= 7,
    },
  ]
  return badges
}
