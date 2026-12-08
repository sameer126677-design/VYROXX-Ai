import { MainSection } from '../types';

const NAV_STATE_STORAGE_PREFIX = 'vyroxx_nav_';

export function loadSavedNavState(uid: string): {
  section?: MainSection;
  projectId?: string | null;
} {
  try {
    const raw = sessionStorage.getItem(`${NAV_STATE_STORAGE_PREFIX}${uid}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { section?: MainSection; projectId?: string | null };
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveNavState(uid: string, section: MainSection, projectId: string | null) {
  try {
    sessionStorage.setItem(
      `${NAV_STATE_STORAGE_PREFIX}${uid}`,
      JSON.stringify({ section, projectId })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearNavState(uid?: string | null) {
  try {
    if (uid) {
      sessionStorage.removeItem(`${NAV_STATE_STORAGE_PREFIX}${uid}`);
    }
  } catch {
    // Ignore
  }
}
