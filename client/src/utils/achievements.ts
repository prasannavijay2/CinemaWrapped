import confetti from 'canvas-confetti';
import type { AchievementTier } from '../types/movie';

export const ACHIEVEMENT_TIERS: AchievementTier[] = [
  {
    threshold: 10,
    id: 'cinema-explorer',
    title: 'Cinema Explorer',
    message: '10 movies in! Your 2026 theatre streak is officially rolling.',
    accent: '#4169FF',
  },
  {
    threshold: 25,
    id: 'movie-lover',
    title: 'Movie Lover',
    message: "25 movies already? You're just getting started!",
    accent: '#D4FF3F',
  },
  {
    threshold: 50,
    id: 'cinema-addict',
    title: 'Cinema Addict',
    message: '50 movies! Cinema is clearly your thing.',
    accent: '#FF408C',
  },
  {
    threshold: 75,
    id: 'theatre-regular',
    title: 'Theatre Regular',
    message: '75 films watched — the projectionist probably knows your seat.',
    accent: '#FF713D',
  },
  {
    threshold: 100,
    id: 'certified-cinephile',
    title: 'Certified Cinephile',
    message: '100 movies? Theatre is your second home.',
    accent: '#8B5CF6',
  },
  {
    threshold: 150,
    id: 'cinema-veriyan',
    title: 'Cinema Veriyan',
    message: 'Cinema Veriyan unlocked! Pure big-screen obsession.',
    accent: '#D4FF3F',
  },
  {
    threshold: 200,
    id: 'cinema-legend',
    title: 'Cinema Legend',
    message: '200 movies watched in 2026. Legendary stamina!',
    accent: '#FFC857',
  },
  {
    threshold: 300,
    id: 'ultimate-cinema-fan',
    title: 'Ultimate Cinema Fan',
    message: '300+ films! You lived inside the cinema universe this year.',
    accent: '#FF408C',
  },
];

export function getUnlockedAchievements(watchedCount: number): AchievementTier[] {
  return ACHIEVEMENT_TIERS.filter((tier) => watchedCount >= tier.threshold);
}

export function getNewlyCrossedAchievement(
  prevCount: number,
  nextCount: number
): AchievementTier | null {
  if (nextCount <= prevCount) return null;
  const crossed = ACHIEVEMENT_TIERS.filter(
    (tier) => prevCount < tier.threshold && nextCount >= tier.threshold
  );
  return crossed.length > 0 ? crossed[crossed.length - 1] : null;
}

export function triggerMilestoneConfetti(reducedMotion = false): void {
  if (reducedMotion || typeof window === 'undefined') return;
  try {
    confetti({
      particleCount: 55,
      spread: 68,
      origin: { y: 0.72 },
      colors: ['#D4FF3F', '#8B5CF6', '#FF408C', '#FFC857', '#4169FF'],
      disableForReducedMotion: true,
    });
  } catch {
    // ignore canvas failures in headless/restricted environments
  }
}

export function playMilestoneChime(soundEnabled: boolean): void {
  if (!soundEnabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.06;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  } catch {
    // ignore audio context errors
  }
}
