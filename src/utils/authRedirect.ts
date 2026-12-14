const REDIRECT_STORAGE_KEY = 'mideessi.auth.redirect';

const getRedirectStorage = () => {
  const globalScope = globalThis as typeof globalThis & {
    __mideessiRedirectStorage?: Map<string, string>;
    sessionStorage?: Storage;
  };

  if (typeof globalScope.sessionStorage !== 'undefined') {
    return globalScope.sessionStorage;
  }

  if (!globalScope.__mideessiRedirectStorage) {
    globalScope.__mideessiRedirectStorage = new Map();
  }

  const fallbackStorage: Storage = {
    length: globalScope.__mideessiRedirectStorage.size,
    clear: () => {
      globalScope.__mideessiRedirectStorage?.clear();
    },
    getItem: (key: string) => {
      const value = globalScope.__mideessiRedirectStorage?.get(key);
      return value ?? null;
    },
    key: (index: number) => {
      const key = Array.from(globalScope.__mideessiRedirectStorage?.keys() ?? [])[index];
      return key ?? null;
    },
    removeItem: (key: string) => {
      globalScope.__mideessiRedirectStorage?.delete(key);
    },
    setItem: (key: string, value: string) => {
      globalScope.__mideessiRedirectStorage?.set(key, value);
    },
  };

  Object.defineProperty(fallbackStorage, 'length', {
    get: () => globalScope.__mideessiRedirectStorage?.size ?? 0,
    configurable: true,
  });

  return fallbackStorage;
};

const isBlockedRedirectTarget = (target: string) => {
  const normalizedTarget = target.trim();
  return (
    !normalizedTarget ||
    !normalizedTarget.startsWith('/') ||
    normalizedTarget === '/login' ||
    normalizedTarget === '/signup' ||
    normalizedTarget.startsWith('/admin')
  );
};

export const getStoredRedirectTarget = (fallback = '/') => {
  try {
    const raw = getRedirectStorage().getItem(REDIRECT_STORAGE_KEY);
    if (!raw) return fallback;

    const value = raw.trim();
    return value.startsWith('/') ? value : fallback;
  } catch {
    return fallback;
  }
};

export const persistRedirectTarget = (target: string | null | undefined) => {
  try {
    const storage = getRedirectStorage();

    if (!target) {
      storage.removeItem(REDIRECT_STORAGE_KEY);
      return;
    }

    const normalizedTarget = target.trim();
    if (isBlockedRedirectTarget(normalizedTarget)) {
      storage.removeItem(REDIRECT_STORAGE_KEY);
      return;
    }

    storage.setItem(REDIRECT_STORAGE_KEY, normalizedTarget);
  } catch {
    // ignore storage errors
  }
};

export const clearStoredRedirectTarget = () => {
  try {
    getRedirectStorage().removeItem(REDIRECT_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
};

export const getRedirectTargetFromLocation = (location?: Location | URL) => {
  if (!location) return null;

  const search = typeof location === 'string' ? '' : location.search;
  const params = new URLSearchParams(search);
  const redirectParam = params.get('redirect');

  if (redirectParam) return redirectParam;

  return null;
};

export const peekStoredRedirectTarget = (): string | null => {
  try {
    const raw = getRedirectStorage().getItem(REDIRECT_STORAGE_KEY);
    if (!raw) return null;
    const value = raw.trim();
    return value.startsWith('/') ? value : null;
  } catch {
    return null;
  }
};
