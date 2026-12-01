import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Page from '../components/Page.jsx';
import MixedText from '../components/MixedText.jsx';
import Markdown from '../components/Markdown.jsx';
import Icon from '../components/Icon.jsx';
import { Loading } from '../components/States.jsx';
import { useRouter } from '../router.jsx';
import { formatDate, parseDateParts, todayISO } from '../lib/dates.js';
import { loadMannaGist, useLiveGist } from '../data/api.js';
import { useChrome } from '../context/ChromeContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useMeta } from '../lib/useMeta.js';
import { shareText } from '../lib/share.js';

const TAMIL_MONTHS = [
  'ஜனவரி',
  'பிப்ரவரி',
  'மார்ச்',
  'ஏப்ரல்',
  'மே',
  'ஜூன்',
  'ஜூலை',
  'ஆகஸ்ட்',
  'செப்டம்பர்',
  'அக்டோபர்',
  'நவம்பர்',
  'டிசம்பர்',
];

const EN_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const isValidManna = (payload) => Boolean(payload && typeof payload.devotions === 'object');

const pad2 = (n) => String(n).padStart(2, '0');

const toMonthKey = (year, month) => `${year}-${pad2(month)}`;

const pickDefaultDate = (dates, today) => {
  if (!dates.length) return null;
  if (today && dates.includes(today)) return today;
  if (today) {
    const past = dates.filter((d) => d <= today);
    if (past.length) return past[past.length - 1];
  }
  return dates[dates.length - 1];
};

function CalendarPicker({
  availableSet,
  selectedDate,
  today,
  onSelectDate,
  onJumpToday,
  defaultDate,
  entries,
}) {
  const initialParts = parseDateParts(selectedDate || today) || { year: 2026, month: 12, day: 1 };
  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const parts = parseDateParts(selectedDate);
    if (parts) {
      setViewYear(parts.year);
      setViewMonth(parts.month);
    }
  }, [selectedDate]);

  const shiftMonth = (delta) => {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setViewYear(nextYear);
    setViewMonth(nextMonth);
  };

  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(viewYear, viewMonth - 1, 1)).getUTCDay();

  const cells = useMemo(() => {
    const items = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      items.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = `${viewYear}-${pad2(viewMonth)}-${pad2(day)}`;
      items.push({
        day,
        iso,
        available: availableSet.has(iso) && (!today || iso <= today),
        isSelected: iso === selectedDate,
        isToday: iso === today,
      });
    }
    return items;
  }, [viewYear, viewMonth, firstWeekday, daysInMonth, availableSet, today, selectedDate]);

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return entries
      .filter((item) => `${item.date} ${item.title} ${item.verse}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [entries, query]);

  return (
    <div className="manna-calendar-panel card" role="region" aria-label="Devotion calendar">
      <div className="cal-header">
        <button
          type="button"
          className="icon-btn small"
          aria-label="Previous month"
          onClick={() => shiftMonth(-1)}
        >
          <Icon name="chevron-left" size={18} />
        </button>
        <div className="cal-month-label">
          <span className="cal-month-ta">{TAMIL_MONTHS[viewMonth - 1]} {viewYear}</span>
          <span className="cal-month-en">{EN_MONTHS[viewMonth - 1]}</span>
        </div>
        <button
          type="button"
          className="icon-btn small"
          aria-label="Next month"
          onClick={() => shiftMonth(1)}
        >
          <Icon name="chevron-right" size={18} />
        </button>
      </div>

      <div className="cal-weekdays" aria-hidden="true">
        {WEEKDAYS.map((wd) => (
          <span key={wd} className="cal-weekday">{wd}</span>
        ))}
      </div>

      <div className="cal-grid" role="grid" aria-label={`${EN_MONTHS[viewMonth - 1]} ${viewYear}`}>
        {cells.map((cell, index) => {
          if (!cell) return <span key={`empty-${toMonthKey(viewYear, viewMonth)}-${index}`} className="cal-empty" />;
          return (
            <button
              key={cell.iso}
              type="button"
              disabled={!cell.available}
              onClick={() => onSelectDate(cell.iso)}
              aria-label={formatDate(cell.iso)}
              aria-pressed={cell.isSelected}
              className={`cal-day ${cell.available ? 'available' : 'disabled'} ${
                cell.isSelected ? 'selected' : ''
              } ${cell.isToday ? 'today' : ''}`}
            >
              <span>{cell.day}</span>
              {cell.available && <i className="cal-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <div className="cal-footer">
        {defaultDate && selectedDate !== defaultDate && (
          <button type="button" className="btn btn-ghost btn-small" onClick={onJumpToday}>
            Jump to Today
          </button>
        )}
        <div className="cal-search">
          <Icon name="search" size={15} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by title, verse or date…"
            aria-label="Search devotions"
          />
          {query && (
            <button type="button" className="search-clear" aria-label="Clear search" onClick={() => setQuery('')}>
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
      </div>

      {query.trim() && (
        <div className="cal-search-results">
          {searchMatches.length > 0 ? (
            searchMatches.map((item) => (
              <button
                key={item.date}
                type="button"
                className={`cal-search-item ${item.date === selectedDate ? 'active' : ''}`}
                onClick={() => {
                  onSelectDate(item.date);
                  setQuery('');
                }}
              >
                <span className="cal-search-date">{formatDate(item.date)}</span>
                <MixedText as="span" size={14} className="cal-search-title">{item.title}</MixedText>
              </button>
            ))
          ) : (
            <p className="muted cal-search-empty">No devotions match your search.</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function MannaScreen({ initialDate = null }) {
  const { navigate, path } = useRouter();
  const validate = useCallback(isValidManna, []);
  const { data: manna, syncing, refresh } = useLiveGist('manna', loadMannaGist, validate);
  const { showToast } = useChrome();
  const { appFontSize } = useSettings();

  const [today, setToday] = useState('');
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [calendarOpen, setCalendarOpen] = useState(false);

  // Keep URL strictly on /home/manna/
  useEffect(() => {
    if (path !== '/home/manna/') {
      navigate('/home/manna/', { replace: true, scroll: false });
    }
  }, [path, navigate]);

  useEffect(() => {
    setToday(todayISO());
  }, []);

  const devotions = manna?.devotions || {};

  const visibleDates = useMemo(() => {
    const all = Object.keys(devotions).sort();
    if (!today) return all;
    const filtered = all.filter((d) => d <= today);
    return filtered.length ? filtered : all;
  }, [devotions, today]);

  const availableSet = useMemo(() => new Set(visibleDates), [visibleDates]);
  const defaultDate = useMemo(() => pickDefaultDate(visibleDates, today), [visibleDates, today]);

  useEffect(() => {
    if (!visibleDates.length) return;
    if (selectedDate && availableSet.has(selectedDate)) return;
    if (defaultDate) setSelectedDate(defaultDate);
  }, [visibleDates, availableSet, selectedDate, defaultDate]);

  const activeDate =
    selectedDate && devotions[selectedDate] ? selectedDate : defaultDate;

  const entry = activeDate ? devotions[activeDate] : null;
  const activeIndex = activeDate ? visibleDates.indexOf(activeDate) : -1;
  const prevDate = activeIndex > 0 ? visibleDates[activeIndex - 1] : null;
  const nextDate =
    activeIndex >= 0 && activeIndex < visibleDates.length - 1 ? visibleDates[activeIndex + 1] : null;

  const entriesDescending = useMemo(
    () =>
      [...visibleDates]
        .reverse()
        .map((date) => ({
          date,
          title: devotions[date]?.title || '',
          verse: devotions[date]?.verse || '',
        })),
    [visibleDates, devotions]
  );

  useMeta(
    'Today’s Manna — Tamil Daily Devotions | Adventist Tamil Tool',
    'Read Tamil daily devotions from Today’s Manna. Pick any date from the calendar; updates sync directly from Gist.'
  );

  const selectDate = (date) => {
    setSelectedDate(date);
    setCalendarOpen(false);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onRefresh = async () => {
    const ok = await refresh();
    showToast(ok ? 'Devotions updated from Gist' : 'Could not reach Gist — using saved data');
  };

  const onShare = async () => {
    if (!entry) return;
    const ok = await shareText({
      title: `${entry.title} (${formatDate(activeDate)})`,
      text: `${formatDate(activeDate)}\n${entry.title}\n\n${entry.verse}\n\n${entry.content}`,
      url: window.location.href,
    });
    showToast(ok ? 'Devotion shared' : 'Could not share');
  };

  return (
    <Page
      title="Today’s Manna"
      eyebrow="தினமன்னா"
      backFallback="/"
      actions={
        <>
          <button
            type="button"
            className={`icon-btn ${calendarOpen ? 'is-read' : ''}`}
            aria-label="Toggle date calendar"
            aria-expanded={calendarOpen}
            onClick={() => setCalendarOpen((v) => !v)}
          >
            <Icon name="calendar" />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Sync devotions from Gist"
            disabled={syncing}
            onClick={onRefresh}
          >
            <Icon name="refresh" className={syncing ? 'spin' : ''} />
          </button>
          {entry && (
            <button type="button" className="icon-btn" aria-label="Share devotion" onClick={onShare}>
              <Icon name="share" />
            </button>
          )}
        </>
      }
    >
      {!manna && <Loading label="Loading devotions…" />}

      {manna && (
        <>
          <div className="manna-toolbar">
            <button
              type="button"
              className="icon-btn manna-step-btn"
              aria-label="Previous devotion"
              disabled={!prevDate}
              onClick={() => prevDate && selectDate(prevDate)}
            >
              <Icon name="chevron-left" size={19} />
            </button>

            <button
              type="button"
              className={`manna-date-trigger ${calendarOpen ? 'open' : ''}`}
              onClick={() => setCalendarOpen((v) => !v)}
              aria-expanded={calendarOpen}
            >
              <Icon name="calendar" size={16} />
              <span className="manna-date-trigger-text">
                {activeDate ? formatDate(activeDate) : 'Select date'}
              </span>
              {activeDate && activeDate === today && <span className="manna-today-chip">Today</span>}
              <Icon name="chevron-down" size={16} className={`manna-chevron ${calendarOpen ? 'rotated' : ''}`} />
            </button>

            <button
              type="button"
              className="icon-btn manna-step-btn"
              aria-label="Next devotion"
              disabled={!nextDate}
              onClick={() => nextDate && selectDate(nextDate)}
            >
              <Icon name="chevron-right" size={19} />
            </button>

            {defaultDate && activeDate !== defaultDate && (
              <button
                type="button"
                className="btn btn-ghost btn-small manna-today-jump"
                onClick={() => selectDate(defaultDate)}
              >
                Today
              </button>
            )}
          </div>

          {calendarOpen && (
            <CalendarPicker
              availableSet={availableSet}
              selectedDate={activeDate}
              today={today}
              onSelectDate={selectDate}
              onJumpToday={() => defaultDate && selectDate(defaultDate)}
              defaultDate={defaultDate}
              entries={entriesDescending}
            />
          )}

          {entry ? (
            <>
              <article className="devotion-reader manna-reader-card">
                <div className="manna-reader-meta">
                  <span className={`date-pill ${activeDate === today ? 'today' : ''}`}>
                    {activeDate === today ? 'Today · ' : ''}
                    {formatDate(activeDate)}
                  </span>
                </div>
                <MixedText as="h2" size={appFontSize + 8} className="devotion-title">
                  {entry.title}
                </MixedText>
                {entry.verse && (
                  <blockquote className="verse-box">
                    <MixedText size={appFontSize + 1}>{entry.verse}</MixedText>
                  </blockquote>
                )}
                <Markdown text={entry.content} size={appFontSize + 1} />
              </article>

              <nav className="reader-nav" aria-label="Devotion navigation">
                {prevDate ? (
                  <button type="button" className="reader-nav-btn" onClick={() => selectDate(prevDate)}>
                    <Icon name="chevron-left" size={18} />
                    <span>
                      <small>Previous</small>
                      <MixedText size={14}>{formatDate(prevDate)}</MixedText>
                    </span>
                  </button>
                ) : (
                  <span />
                )}
                {nextDate ? (
                  <button type="button" className="reader-nav-btn next" onClick={() => selectDate(nextDate)}>
                    <span>
                      <small>Next</small>
                      <MixedText size={14}>{formatDate(nextDate)}</MixedText>
                    </span>
                    <Icon name="chevron-right" size={18} />
                  </button>
                ) : (
                  <span />
                )}
              </nav>
            </>
          ) : (
            <p className="muted center">No devotions available yet.</p>
          )}
        </>
      )}
    </Page>
  );
}
