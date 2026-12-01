import { useCallback, useEffect, useState } from 'react';
import { BASE, withBase } from '../lib/paths.js';
import { useData, useDataContext } from '../context/DataContext.jsx';

export const LIVE_GISTS = {
  manna: 'https://gist.githubusercontent.com/ATtool/e3a8241e07503969cb06448a32eb4382/raw/manna.json',
  magazines: 'https://gist.githubusercontent.com/ATtool/9148fb9b8a3238acc50c2c5fb80d80bc/raw/magazines.json',
  sabbath: 'https://gist.githubusercontent.com/ATtool/515dee23d057c967636146fded6645f4/raw/SSl-Ta',
};

const GIST_META = {
  manna: { id: 'e3a8241e07503969cb06448a32eb4382', file: 'manna.json' },
  magazines: { id: '9148fb9b8a3238acc50c2c5fb80d80bc', file: 'magazines.json' },
  sabbath: { id: '515dee23d057c967636146fded6645f4', file: 'SSl-Ta' },
};

const GIST_CACHE_NAME = 'att-gist-live-v1';
const BUILD_TIME = typeof __BUILD_TIME__ !== 'undefined' ? __BUILD_TIME__ : 0;
const API_COOLDOWN_MS = 60_000;
const lastApiAttempt = {};

const fetchJSON = async (path, options = {}) => {
  const url = /^https?:\/\//i.test(path) ? path : withBase(path);
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`Request failed (${response.status}) for ${path}`);
  return response.json();
};

const cacheKeyFor = (key) => {
  if (typeof window === 'undefined') return null;
  return `${window.location.origin}${BASE}__live_gist/${key}.json`;
};

export const readLiveGistCache = async (key) => {
  try {
    if (typeof caches === 'undefined') return null;
    const url = cacheKeyFor(key);
    if (!url) return null;
    const cache = await caches.open(GIST_CACHE_NAME);
    const match = await cache.match(url);
    if (!match) return null;
    const record = await match.json();
    if (!record || !record.data) return null;
    if (BUILD_TIME && (!record.fetchedAt || record.fetchedAt <= BUILD_TIME)) return null;
    return record;
  } catch {
    return null;
  }
};

const writeLiveGistCache = async (key, data) => {
  try {
    if (typeof caches === 'undefined') return;
    const url = cacheKeyFor(key);
    if (!url) return;
    const cache = await caches.open(GIST_CACHE_NAME);
    const body = JSON.stringify({ fetchedAt: Date.now(), data });
    await cache.put(
      url,
      new Response(body, {
        headers: { 'content-type': 'application/json; charset=utf-8' },
      })
    );
  } catch {
    /* ignore cache write failure */
  }
};

const fetchFromGistApi = async (key) => {
  const meta = GIST_META[key];
  if (!meta) throw new Error(`Unknown gist: ${key}`);
  const response = await fetch(`https://api.github.com/gists/${meta.id}?t=${Date.now()}`, {
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Gist API HTTP ${response.status}`);
  const gist = await response.json();
  const files = gist?.files || {};
  const file = files[meta.file] || Object.values(files)[0];
  if (!file) throw new Error(`Missing file in gist ${meta.id}`);
  if (!file.truncated && typeof file.content === 'string') {
    return JSON.parse(file.content);
  }
  if (file.raw_url) {
    return fetchJSON(file.raw_url, { cache: 'no-store' });
  }
  throw new Error(`No content or raw_url for gist ${key}`);
};

export const loadHome = () => fetchJSON('data/home.json');
export const loadStats = () => fetchJSON('data/stats.json');
export const loadMeta = (collection) => fetchJSON(`data/meta/${collection}.json`);
export const loadSong = (collection, id) => fetchJSON(`data/songs/${collection}/${id}.json`);

export const loadGistWithFallback = async (key) => {
  const cached = await readLiveGistCache(key);
  if (cached && cached.fetchedAt > BUILD_TIME) {
    return cached.data;
  }
  return fetchJSON(`data/gist/${key}.json`);
};

export const loadMannaGist = () => loadGistWithFallback('manna');
export const loadSabbathGist = () => loadGistWithFallback('sabbath');
export const loadMagazines = () => loadGistWithFallback('magazines');

export const fetchLive = async (key, { force = false } = {}) => {
  const rawUrl = LIVE_GISTS[key];
  if (!rawUrl) throw new Error(`Unknown gist: ${key}`);

  const now = Date.now();
  const canTryApi = force || !lastApiAttempt[key] || now - lastApiAttempt[key] > API_COOLDOWN_MS;
  let data = null;

  if (canTryApi) {
    lastApiAttempt[key] = now;
    try {
      data = await fetchFromGistApi(key);
    } catch {
      /* fallback to raw gist URL */
    }
  }

  if (!data) {
    data = await fetchJSON(`${rawUrl}?t=${Date.now()}`, { cache: 'no-store' });
  }

  await writeLiveGistCache(key, data);
  return data;
};

export function useLiveGist(key, fallbackLoader, validate) {
  const { data, loading, error } = useData(key, fallbackLoader);
  const { put } = useDataContext();
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const cached = await readLiveGistCache(key);
        if (alive && cached && cached.fetchedAt > BUILD_TIME && (!validate || validate(cached.data))) {
          put(key, cached.data);
        }
      } catch {
        /* ignore */
      }
      try {
        const live = await fetchLive(key);
        if (alive && live && (!validate || validate(live))) {
          put(key, live);
        }
      } catch {
        /* offline or unreachable — keep cached/bundled copy */
      }
    })();
    return () => {
      alive = false;
    };
  }, [key, put, validate]);

  const refresh = useCallback(async () => {
    setSyncing(true);
    try {
      const live = await fetchLive(key, { force: true });
      if (live && (!validate || validate(live))) {
        put(key, live);
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setSyncing(false);
    }
  }, [key, put, validate]);

  return { data, loading, error, syncing, refresh };
}

export const gistKeyFor = {
  manna: 'manna',
  magazines: 'magazines',
  sabbath: 'sabbath',
};
