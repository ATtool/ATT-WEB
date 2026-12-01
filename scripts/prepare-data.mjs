import fs from 'node:fs/promises';
import path from 'node:path';
import { slugify } from '../shared/slug.js';
import { EGW_BOOKS_DATA } from '../src/data/books.js';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'assets', 'data');
const GIST = path.join(ROOT, 'public', 'data', 'gist');
const OUT = path.join(ROOT, 'public', 'data');

const readJSON = async (file) => JSON.parse(await fs.readFile(file, 'utf8'));
const writeJSON = async (file, value) => {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(value), 'utf8');
};
const clean = (value) => String(value ?? '').replace(/\r\n/g, '\n').trim();

const firstLine = (lyrics) => {
  const lines = clean(lyrics).split('\n');
  for (const line of lines) {
    const value = line
      .replace(/^\s*\[(verse|chorus)[^\]]*\]\s*/i, '')
      .replace(/^\s*\d{1,3}[.)]\s*/, '')
      .trim();
    if (value) return value.slice(0, 140);
  }
  return '';
};

const zionRaw = (await readJSON(path.join(SRC, 'zion.json'))).songs;
const thirRaw = (await readJSON(path.join(SRC, 'Thirumarai.json'))).songs;

const usedZionIds = new Set();
const zion = zionRaw.map((song, index) => {
  let id = String(song.id ?? song.song_number ?? index + 1);
  while (usedZionIds.has(id)) id = `${id}-${index + 1}`;
  usedZionIds.add(id);
  const number = String(song.song_number ?? song.id ?? index + 1);
  const titleEn = clean(song.title_english);
  return {
    id,
    collection: 'zion',
    number,
    hopeNumber: null,
    title_ta: clean(song.title_tamil),
    title_en: titleEn,
    category: clean(song.category),
    category_en: clean(song['category-en']),
    categorySlug: '',
    lyrics: clean(song.lyrics),
    translit: clean(song.lyrics_transliteration),
    combined: clean(song.lyrics_combined),
    firstLine: firstLine(song.lyrics),
    slug: slugify(titleEn, `song-${number}`),
  };
});

const categoryMap = new Map();
for (const song of zion) {
  const label = song.category || song.category_en || 'Other';
  if (!categoryMap.has(label)) {
    categoryMap.set(label, {
      name: label,
      nameEn: song.category_en,
      slug: slugify(song.category_en || song.category, `category-${categoryMap.size + 1}`),
      count: 0,
    });
  }
  const entry = categoryMap.get(label);
  entry.count += 1;
  song.categorySlug = entry.slug;
}
const zionCategories = [...categoryMap.values()];
const seenCategorySlugs = new Set();
for (const category of zionCategories) {
  let slug = category.slug;
  let n = 2;
  while (seenCategorySlugs.has(slug)) slug = `${category.slug}-${n++}`;
  seenCategorySlugs.add(slug);
  category.slug = slug;
}
for (const song of zion) {
  const match = zionCategories.find((c) => c.name === (song.category || song.category_en || 'Other'));
  if (match) song.categorySlug = match.slug;
}

const usedThirIds = new Set();
const thirumarai = thirRaw.map((song, index) => {
  let id = String(song.id ?? index + 1);
  while (usedThirIds.has(id)) id = `${id}-${index + 1}`;
  usedThirIds.add(id);
  const number = String(song.song_number ?? song.id ?? index + 1);
  const hopeNumber =
    song.Song_number_by_Nambikaiyen_Geethagal != null && String(song.Song_number_by_Nambikaiyen_Geethagal).trim() !== ''
      ? String(song.Song_number_by_Nambikaiyen_Geethagal)
      : null;
  const titleEn = clean(song.song_title_english);
  return {
    id,
    collection: 'thirumarai',
    number,
    hopeNumber,
    title_ta: clean(song.song_title_tamil),
    title_en: titleEn,
    category: '',
    category_en: '',
    categorySlug: '',
    lyrics: clean(song.lyrics),
    translit: clean(song.lyrics_transliteration),
    combined: clean(song.lyrics_combined),
    firstLine: firstLine(song.lyrics),
    slug: slugify(titleEn, `song-${number}`),
  };
});

const meta = (song) => ({
  id: song.id,
  number: song.number,
  hopeNumber: song.hopeNumber,
  title_ta: song.title_ta,
  title_en: song.title_en,
  category: song.category,
  category_en: song.category_en,
  categorySlug: song.categorySlug,
  firstLine: song.firstLine,
  slug: song.slug,
});

const zionMeta = {
  collection: 'zion',
  count: zion.length,
  categories: zionCategories,
  songs: zion.map(meta),
};
const thirMeta = {
  collection: 'thirumarai',
  count: thirumarai.length,
  categories: [],
  songs: thirumarai.map(meta),
};

await writeJSON(path.join(OUT, 'meta', 'zion.json'), zionMeta);
await writeJSON(path.join(OUT, 'meta', 'thirumarai.json'), thirMeta);

const writeSongs = async (collection, songs) => {
  await fs.rm(path.join(OUT, 'songs', collection), { recursive: true, force: true });
  await fs.mkdir(path.join(OUT, 'songs', collection), { recursive: true });
  for (let i = 0; i < songs.length; i += 1) {
    const song = songs[i];
    const prev = songs[i - 1];
    const next = songs[i + 1];
    const brief = (s) =>
      s
        ? {
            id: s.id,
            slug: s.slug,
            number: s.number,
            hopeNumber: s.hopeNumber,
            title_ta: s.title_ta,
            title_en: s.title_en,
          }
        : null;
    await writeJSON(path.join(OUT, 'songs', collection, `${song.id}.json`), {
      ...song,
      prev: brief(prev),
      next: brief(next),
    });
  }
};
await writeSongs('zion', zion);
await writeSongs('thirumarai', thirumarai);

// ---------------------------------------------------------------------------
// Gist-derived summary data (full gist files live in public/data/gist/)
// ---------------------------------------------------------------------------
const manna = await readJSON(path.join(GIST, 'manna.json'));
const magazines = await readJSON(path.join(GIST, 'magazines.json'));
const sabbath = await readJSON(path.join(GIST, 'sabbath.json'));

// Clean up legacy per-day / per-lesson files so only single-URL gist data is used.
await fs.rm(path.join(OUT, 'manna'), { recursive: true, force: true });
await fs.rm(path.join(OUT, 'sabbath'), { recursive: true, force: true });
await fs.rm(path.join(OUT, 'manna-index.json'), { force: true });
await fs.rm(path.join(OUT, 'sabbath-index.json'), { force: true });

const devotions = manna.devotions || {};
const mannaDates = Object.keys(devotions).sort().reverse();

const parseFrontmatter = (text) => {
  const raw = String(text || '');
  const match = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  const fields = {};
  if (match) {
    for (const line of match[1].split('\n')) {
      const m = line.match(/^\s*([A-Za-z_][\w-]*)\s*:\s*(.*)\s*$/);
      if (m) fields[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
    }
  }
  return { fields, body: match ? raw.slice(match[0].length) : raw };
};

const quarterInfo = sabbath.quarter_info?.info || {};
const lessonKeys = Object.keys(sabbath.lessons || {}).sort();
const lessons = lessonKeys.map((key) => {
  const lesson = sabbath.lessons[key] || {};
  const info = lesson.info || {};
  const dayKeys = Object.keys(lesson).filter((k) => k !== 'info');
  return {
    key,
    title: clean(info.title),
    start: clean(info.start_date),
    end: clean(info.end_date),
    days: dayKeys.map((dayKey) => {
      const { fields } = parseFrontmatter(lesson[dayKey]);
      return {
        key: dayKey,
        title: clean(fields.title) || (dayKey === 'inside-story' ? 'Inside Story' : `Day ${dayKey}`),
        date: clean(fields.date),
      };
    }),
  };
});
const sabbathIndex = {
  quarter: {
    title: clean(quarterInfo.title),
    description: clean(quarterInfo.description),
    start: clean(quarterInfo.start_date),
    end: clean(quarterInfo.end_date),
    humanDate: clean(quarterInfo.human_date),
    colorPrimary: clean(quarterInfo.color_primary),
    splash: clean(quarterInfo.splash),
  },
  lessons,
};

const today = new Date();
const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
  today.getDate()
).padStart(2, '0')}`;

const pickMannaDate = () => {
  if (devotions[todayISO]) return todayISO;
  const past = mannaDates.filter((d) => d <= todayISO);
  return past[0] || mannaDates[0] || null;
};

const parseDMY = (value) => {
  const m = String(value || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
};
const currentLesson =
  lessons.find((lesson) => {
    const start = parseDMY(lesson.start);
    const end = parseDMY(lesson.end);
    return start && end && todayISO >= start && todayISO <= end;
  }) || lessons[lessons.length - 1] || null;

const latestMagazine =
  [...(magazines.magazines || [])].sort((a, b) => String(b.date_val).localeCompare(String(a.date_val)))[0] ||
  null;

const home = {
  builtAt: new Date().toISOString(),
  manna: pickMannaDate()
    ? {
        date: pickMannaDate(),
        title: clean(devotions[pickMannaDate()].title),
        verse: clean(devotions[pickMannaDate()].verse),
        excerpt: clean(devotions[pickMannaDate()].content).slice(0, 240),
      }
    : null,
  sabbath: currentLesson
    ? {
        quarterTitle: sabbathIndex.quarter.title,
        lessonKey: currentLesson.key,
        lessonTitle: currentLesson.title,
        start: currentLesson.start,
        end: currentLesson.end,
      }
    : null,
  magazine: latestMagazine,
  counts: {
    zion: zion.length,
    thirumarai: thirumarai.length,
    books: EGW_BOOKS_DATA.length,
  },
};
await writeJSON(path.join(OUT, 'home.json'), home);

const stats = {
  zion: zion.length,
  thirumarai: thirumarai.length,
  thirumaraiHope: thirumarai.filter((s) => s.hopeNumber).length,
  thirumaraiOld: thirumarai.length,
  categories: zionCategories.length,
  books: EGW_BOOKS_DATA.length,
  manna: mannaDates.length,
  magazines: (magazines.magazines || []).length,
  sabbathLessons: lessons.length,
};
await writeJSON(path.join(OUT, 'stats.json'), stats);

console.log(
  `[data] zion=${stats.zion} thirumarai=${stats.thirumarai} (hope ${stats.thirumaraiHope}) ` +
    `other=${stats.other} books=${stats.books} manna=${stats.manna} sabbath=${stats.sabbathLessons}`
);
