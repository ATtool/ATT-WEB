import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Page from '../components/Page.jsx';
import MixedText from '../components/MixedText.jsx';
import Markdown from '../components/Markdown.jsx';
import Icon from '../components/Icon.jsx';
import { Loading } from '../components/States.jsx';
import { useRouter } from '../router.jsx';
import { dayLabel, formatDate, formatRange, todayISO } from '../lib/dates.js';
import { loadSabbathGist, useLiveGist } from '../data/api.js';
import { buildSabbathIndex, parseFrontmatter } from '../../shared/sabbath.js';
import { useSettings } from '../context/SettingsContext.jsx';
import { useChrome } from '../context/ChromeContext.jsx';
import { useMeta } from '../lib/useMeta.js';
import { shareText } from '../lib/share.js';

const isValidSabbath = (payload) => Boolean(payload && typeof payload.lessons === 'object');

const parseDMY = (value) => {
  const match = String(value || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
};

const isCurrent = (lesson, today) => {
  if (!today) return false;
  const start = parseDMY(lesson.start);
  const end = parseDMY(lesson.end);
  return Boolean(start && end && today >= start && today <= end);
};

export default function SabbathScreen({ initialLesson = null, initialDay = null }) {
  const { navigate, path } = useRouter();
  const validate = useCallback(isValidSabbath, []);
  const { data: sabbath, syncing, refresh } = useLiveGist('sabbath', loadSabbathGist, validate);
  const { typography, appFontSize } = useSettings();
  const { showToast } = useChrome();

  const [today, setToday] = useState('');
  const [read, setRead] = useState([]);
  const [view, setView] = useState(() => {
    if (initialLesson && initialDay) {
      return { mode: 'day', lessonKey: initialLesson, dayKey: initialDay, from: 'lesson' };
    }
    if (initialLesson) {
      return { mode: 'lesson', lessonKey: initialLesson };
    }
    return { mode: 'list' };
  });

  // Keep URL strictly on /home/sabbath-school/
  useEffect(() => {
    if (path !== '/home/sabbath-school/') {
      navigate('/home/sabbath-school/', { replace: true, scroll: false });
    }
  }, [path, navigate]);

  useEffect(() => {
    setToday(todayISO());
    try {
      const stored = JSON.parse(window.localStorage.getItem('@sabbath_read') || '[]');
      setRead(Array.isArray(stored) ? stored : []);
    } catch {
      setRead([]);
    }
  }, []);

  useMeta(
    'Sabbath School Lessons — Tamil | Adventist Tamil Tool',
    'Read the current Sabbath School quarter in Tamil, with every lesson and daily section synced from Gist.'
  );

  const index = useMemo(() => (sabbath ? buildSabbathIndex(sabbath) : null), [sabbath]);

  const flatDays = useMemo(() => {
    if (!index) return [];
    const list = [];
    for (const lesson of index.lessons) {
      for (const day of lesson.days) {
        list.push({ lessonKey: lesson.key, lessonTitle: lesson.title, dayKey: day.key, dayTitle: day.title });
      }
    }
    return list;
  }, [index]);

  const todayTarget = useMemo(() => {
    if (!index || !today) return null;
    for (const lesson of index.lessons) {
      for (const day of lesson.days) {
        if (parseDMY(day.date) === today) {
          return { lessonKey: lesson.key, dayKey: day.key };
        }
      }
    }
    const current = index.lessons.find((lesson) => isCurrent(lesson, today));
    if (current && current.days[0]) {
      return { lessonKey: current.key, dayKey: current.days[0].key };
    }
    return null;
  }, [index, today]);

  const scrollTop = () => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openList = () => {
    setView({ mode: 'list' });
    scrollTop();
  };

  const openLesson = (lessonKey) => {
    setView({ mode: 'lesson', lessonKey });
    scrollTop();
  };

  const openDay = (lessonKey, dayKey, from = 'lesson') => {
    setView({ mode: 'day', lessonKey, dayKey, from });
    scrollTop();
  };

  const onRefresh = async () => {
    const ok = await refresh();
    showToast(ok ? 'Sabbath School updated from Gist' : 'Could not reach Gist — using saved data');
  };

  if (!index) {
    return (
      <Page title="Sabbath School" eyebrow="சபாத் பள்ளி" backFallback="/">
        <Loading label="Loading Sabbath School…" />
      </Page>
    );
  }

  const refreshBtn = (
    <button
      type="button"
      className="icon-btn"
      aria-label="Sync Sabbath School from Gist"
      disabled={syncing}
      onClick={onRefresh}
    >
      <Icon name="refresh" className={syncing ? 'spin' : ''} />
    </button>
  );

  // ------------------------------------------------------------------
  // Day Reader Mode
  // ------------------------------------------------------------------
  if (view.mode === 'day') {
    const lesson = index.lessons.find((item) => item.key === view.lessonKey);
    const rawDay = sabbath?.lessons?.[view.lessonKey]?.[view.dayKey];

    if (!lesson || !rawDay) {
      return (
        <Page
          title="Sabbath School"
          eyebrow={index.quarter.title}
          onBack={openList}
          actions={refreshBtn}
        >
          <div className="state">
            <p>This lesson section is not available in the current quarter.</p>
            <button type="button" className="btn btn-ghost" onClick={openList}>
              All lessons
            </button>
          </div>
        </Page>
      );
    }

    const { fields, body } = parseFrontmatter(rawDay);
    const dayTitle = String(fields.title || '').trim() || dayLabel(view.dayKey);
    const dayDate = String(fields.date || '').trim();
    const content = String(body || '').trim();

    const flatIdx = flatDays.findIndex(
      (item) => item.lessonKey === view.lessonKey && item.dayKey === view.dayKey
    );
    const prev = flatIdx > 0 ? flatDays[flatIdx - 1] : null;
    const next = flatIdx >= 0 && flatIdx < flatDays.length - 1 ? flatDays[flatIdx + 1] : null;

    const readKey = `sabbath:${view.lessonKey}:${view.dayKey}`;
    const isRead = read.includes(readKey);

    const toggleRead = () => {
      const updated = isRead ? read.filter((item) => item !== readKey) : [...read, readKey];
      setRead(updated);
      try {
        window.localStorage.setItem('@sabbath_read', JSON.stringify(updated));
      } catch {
        /* ignore */
      }
      showToast(isRead ? 'Marked as unread' : 'Marked as read');
    };

    const onShare = async () => {
      const ok = await shareText({
        title: dayTitle,
        text: `${lesson.title}\n${dayTitle}\n\n${content}`,
        url: window.location.href,
      });
      showToast(ok ? 'Lesson shared' : 'Could not share');
    };

    return (
      <Page
        title={dayTitle}
        eyebrow={`Lesson ${view.lessonKey} · ${lesson.title}`}
        onBack={() => (view.from === 'list' ? openList() : openLesson(view.lessonKey))}
        actions={
          <>
            <button
              type="button"
              className={`icon-btn ${isRead ? 'is-read' : ''}`}
              aria-label={isRead ? 'Mark as unread' : 'Mark as read'}
              onClick={toggleRead}
            >
              <Icon name="check" />
            </button>
            {refreshBtn}
            <button type="button" className="icon-btn" aria-label="Share lesson" onClick={onShare}>
              <Icon name="share" />
            </button>
          </>
        }
      >
        <div className="day-tabs" role="tablist">
          {lesson.days.map((day) => (
            <button
              key={day.key}
              type="button"
              role="tab"
              aria-selected={day.key === view.dayKey}
              onClick={() => openDay(view.lessonKey, day.key, view.from)}
              className={`day-tab ${day.key === view.dayKey ? 'active' : ''}`}
            >
              {day.key === 'inside-story' ? 'Story' : day.key}
            </button>
          ))}
        </div>

        <div className="day-meta">
          <span>{formatDate(dayDate)}</span>
          {isRead && (
            <span className="read-badge">
              <Icon name="check" size={13} /> Read
            </span>
          )}
        </div>

        <article className="sabbath-content">
          <Markdown text={content} size={appFontSize + 1} />
        </article>

        <nav className="reader-nav" aria-label="Lesson navigation">
          {prev ? (
            <button
              type="button"
              className="reader-nav-btn"
              onClick={() => openDay(prev.lessonKey, prev.dayKey, view.from)}
            >
              <Icon name="chevron-left" size={18} />
              <span>
                <small>Previous</small>
                <MixedText size={14}>{prev.dayTitle}</MixedText>
              </span>
            </button>
          ) : (
            <span />
          )}
          {next ? (
            <button
              type="button"
              className="reader-nav-btn next"
              onClick={() => openDay(next.lessonKey, next.dayKey, view.from)}
            >
              <span>
                <small>Next</small>
                <MixedText size={14}>{next.dayTitle}</MixedText>
              </span>
              <Icon name="chevron-right" size={18} />
            </button>
          ) : (
            <span />
          )}
        </nav>
      </Page>
    );
  }

  // ------------------------------------------------------------------
  // Lesson Overview Mode
  // ------------------------------------------------------------------
  if (view.mode === 'lesson') {
    const lesson = index.lessons.find((item) => item.key === view.lessonKey);

    if (!lesson) {
      return (
        <Page title="Sabbath School" eyebrow={index.quarter.title} onBack={openList} actions={refreshBtn}>
          <div className="state">
            <p>Lesson not found in the current quarter.</p>
            <button type="button" className="btn btn-ghost" onClick={openList}>
              All lessons
            </button>
          </div>
        </Page>
      );
    }

    return (
      <Page
        title={`Lesson ${lesson.key}`}
        eyebrow={index.quarter.title}
        onBack={openList}
        actions={refreshBtn}
      >
        <div className="lesson-hero">
          <MixedText as="h1" size={typography.h1.fontSize} className="lesson-hero-title">
            {lesson.title}
          </MixedText>
          <span className="lesson-hero-dates">{formatRange(lesson.start, lesson.end)}</span>
        </div>

        <div className="lesson-days-grid">
          {lesson.days.map((day) => {
            const isTodayDay = today && parseDMY(day.date) === today;
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => openDay(lesson.key, day.key, 'lesson')}
                className={`lesson-day-card ${isTodayDay ? 'today' : ''}`}
              >
                <span className="lesson-day-key">{day.key === 'inside-story' ? 'Story' : day.key}</span>
                <MixedText as="span" size={15} className="lesson-day-title">
                  {day.title}
                </MixedText>
                {day.date && (
                  <span className="lesson-day-date">
                    {isTodayDay ? 'Today · ' : ''}
                    {formatDate(day.date)}
                  </span>
                )}
                <Icon name="chevron-right" size={16} />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => openDay(lesson.key, lesson.days[0]?.key || '01', 'lesson')}
          className="btn btn-primary btn-wide"
        >
          Start reading <Icon name="chevron-right" size={17} />
        </button>
      </Page>
    );
  }

  // ------------------------------------------------------------------
  // Quarter & Lessons List Mode
  // ------------------------------------------------------------------
  return (
    <Page title="Sabbath School" eyebrow="சபாத் பள்ளி" backFallback="/" actions={refreshBtn}>
      <section className="quarter-hero">
        <span className="quarter-kicker">Current quarter</span>
        <MixedText as="h1" size={typography.h1.fontSize} className="quarter-title">
          {index.quarter.title}
        </MixedText>
        <div className="quarter-dates">
          {formatRange(index.quarter.start, index.quarter.end)}
        </div>
        {index.quarter.description && (
          <div className="quarter-desc">
            <Markdown text={index.quarter.description} size={14} />
          </div>
        )}
        {todayTarget && (
          <div className="quarter-actions">
            <button
              type="button"
              className="btn btn-primary btn-small"
              onClick={() => openDay(todayTarget.lessonKey, todayTarget.dayKey, 'list')}
            >
              Read Today’s Lesson <Icon name="chevron-right" size={15} />
            </button>
          </div>
        )}
      </section>

      <div className="lesson-list">
        {index.lessons.map((lesson) => (
          <article key={lesson.key} className={`card lesson-card ${isCurrent(lesson, today) ? 'current' : ''}`}>
            <div className="lesson-head">
              <span className="lesson-num">{lesson.key}</span>
              <div className="lesson-head-text">
                <MixedText as="h2" size={typography.title.fontSize + 1} className="lesson-title">
                  {lesson.title}
                </MixedText>
                <span className="lesson-dates">{formatRange(lesson.start, lesson.end)}</span>
              </div>
              {isCurrent(lesson, today) && <span className="badge-current">This week</span>}
            </div>
            <div className="day-chips">
              {lesson.days.map((day) => {
                const isTodayDay = today && parseDMY(day.date) === today;
                return (
                  <button
                    key={day.key}
                    type="button"
                    onClick={() => openDay(lesson.key, day.key, 'list')}
                    className={`day-chip ${isTodayDay ? 'today' : ''}`}
                  >
                    <span className="day-chip-key">
                      {day.key === 'inside-story' ? 'Story' : day.key}
                      {isTodayDay ? ' · Today' : ''}
                    </span>
                    <span className="day-chip-title">{day.title}</span>
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={() => openLesson(lesson.key)} className="lesson-open">
              Lesson overview <Icon name="chevron-right" size={16} />
            </button>
          </article>
        ))}
      </div>
    </Page>
  );
}
