import type { Answers } from '../core/match';

// Answers stay on this device only. Storage can be unavailable (private
// browsing, blocked site data), so every access is wrapped and optional.

export interface SavedProgress {
  party?: string;
  answers: Answers;
}

const key = (electionId: string) => `politicompass:${electionId}`;

export function loadProgress(electionId: string): SavedProgress {
  try {
    const raw = localStorage.getItem(key(electionId));
    if (raw) return JSON.parse(raw) as SavedProgress;
  } catch {
    /* ignore */
  }
  return { answers: {} };
}

export function saveProgress(electionId: string, progress: SavedProgress): void {
  try {
    localStorage.setItem(key(electionId), JSON.stringify(progress));
  } catch {
    /* ignore */
  }
}

export function clearProgress(electionId: string): void {
  try {
    localStorage.removeItem(key(electionId));
  } catch {
    /* ignore */
  }
}
