import React, { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import MixedText from '../components/MixedText.jsx';
import { Link } from '../router.jsx';
import { withBase } from '../lib/paths.js';
import { formatDate, todayISO } from '../lib/dates.js';
import { useData, useDataContext } from '../context/DataContext.jsx';
import { loadHome, fetchLive, readLiveGistCache } from '../data/api.js';
import { useChrome } from '../context/ChromeContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useMeta } from '../lib/useMeta.js';

const parseDMY = (value) => {
  const match = String(value || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
};

const pickManna = (devotions, today = todayISO()) => {
  if (!devotions) return null;
  const dates = Object.keys(devotions).sort();
  const date = devotions[today]
    ? today
    : [...dates].reverse().find((item) => item <= today) || dates[dates.length - 1];
  if (!date) return null;
  const entry = devotions[date] || {};
  return {
    date,
    title: entry.title || '',
    verse: entry.verse || '',
    excerpt: String(entry.content || '').slice(0, 240),
  };
};

const currentSabbath = (sabbath, today = todayISO()) => {
  const lessons = Object.entries(sabbath?.lessons || {}).sort(([a], [b]) => a.localeCompare(b));
  if (!lessons.length) return null;
  const found = lessons.find(([, lesson]) => {
    const start = parseDMY(lesson?.info?.start_date);
    const end = parseDMY(lesson?.info?.end_date);
    return start && end && today >= start && today <= end;
  });
  const [key, lesson] = found || lessons[lessons.length - 1];
  return {
    quarterTitle: sabbath?.quarter_info?.info?.title || '',
    lessonKey: key,
    lessonTitle: lesson?.info?.title || '',
    start: lesson?.info?.start_date || '',
    end: lesson?.info?.end_date || '',
  };
};

export default function Home() {
  const { data: home } = useData('home', loadHome);
  const { put } = useDataContext();
  const [live, setLive] = useState(null);
  const { openDrawer, canOfferInstall } = useChrome();
  const { typography } = useSettings();
  const [installLang, setInstallLang] = React.useState('en');
  const playStoreUrl = 'https://play.google.com/store/apps/details?id=com.adventisttamiltool.adventisttamiltool&pcampaignid=web_share';

  useMeta(
    'Adventist Tamil Tool — Tamil Songs, Sabbath School & EGW Books',
    'Tamil Christian songs, Today’s Manna, Sabbath School lessons, magazines and EGW books. Works offline on iPhone and Android.'
  );

  useEffect(() => {
    if (!home) return undefined;
    let alive = true;
    const applyPayloads = (mannaVal, magVal, sabbathVal) => {
      if (!alive) return;
      const next = { ...home };
      if (mannaVal?.devotions) {
        next.manna = pickManna(mannaVal.devotions);
        put('manna', mannaVal);
      }
      if (Array.isArray(magVal?.magazines)) {
        next.magazine = [...magVal.magazines].sort((a, b) =>
          String(b.date_val).localeCompare(String(a.date_val))
        )[0];
        put('magazines', magVal);
      }
      if (sabbathVal?.lessons) {
        next.sabbath = currentSabbath(sabbathVal);
        put('sabbath', sabbathVal);
      }
      setLive(next);
    };

    const load = async () => {
      const [cManna, cMag, cSabbath] = await Promise.all([
        readLiveGistCache('manna'),
        readLiveGistCache('magazines'),
        readLiveGistCache('sabbath'),
      ]);
      if (cManna?.data || cMag?.data || cSabbath?.data) {
        applyPayloads(cManna?.data, cMag?.data, cSabbath?.data);
      }

      const results = await Promise.allSettled([
        fetchLive('manna'),
        fetchLive('magazines'),
        fetchLive('sabbath'),
      ]);
      if (!alive) return;
      const [manna, magazines, sabbath] = results;
      applyPayloads(
        manna.status === 'fulfilled' ? manna.value : cManna?.data,
        magazines.status === 'fulfilled' ? magazines.value : cMag?.data,
        sabbath.status === 'fulfilled' ? sabbath.value : cSabbath?.data
      );
    };
    load();
    return () => {
      alive = false;
    };
  }, [home, put]);

  const view = live || home;

  return (
    <div className="home">
      <header className="home-header">
        <button type="button" className="icon-btn" aria-label="Open menu" onClick={openDrawer}>
          <Icon name="menu" />
        </button>
        <div className="home-brand">
          <img src={withBase('icons/logo-256.png')} alt="" width="38" height="38" className="brand-logo" />
          <div className="brand-text">
            <span className="brand-title">Adventist Tamil Tool</span>
          </div>
        </div>
        <Link to="/home/settings/" className="icon-btn" aria-label="Settings">
          <Icon name="settings" />
        </Link>
      </header>
      <main className="home-main">
        <div className="home-grid">
          <section className="section">
            <div className="section-head">
              <MixedText as="h2" size={typography.h2.fontSize}>Today’s Manna</MixedText>
              <Link to="/home/manna/" className="section-link">All devotions</Link>
            </div>
            {view?.manna ? (
              <Link to="/home/manna/" className="card manna-card">
                <div className="manna-top">
                  <span className="date-pill">{formatDate(view.manna.date)}</span>
                  <span className="card-arrow"><Icon name="chevron-right" size={18} /></span>
                </div>
                <MixedText as="h3" size={typography.title.fontSize + 2} className="card-title">
                  {view.manna.title}
                </MixedText>
                <p className="card-excerpt">{view.manna.verse || view.manna.excerpt}</p>
                <span className="read-more">Read devotion <Icon name="arrow-up" size={14} className="rot-45" /></span>
              </Link>
            ) : (
              <div className="card skeleton-card">Devotions will appear here.</div>
            )}
          </section>

          <section className="section">
            <div className="section-head">
              <MixedText as="h2" size={typography.h2.fontSize}>Sabbath School</MixedText>
              <Link to="/home/sabbath-school/" className="section-link">All lessons</Link>
            </div>
            {view?.sabbath ? (
              <Link to="/home/sabbath-school/" className="card sabbath-card">
                <span className="sabbath-quarter">{view.sabbath.quarterTitle}</span>
                <MixedText as="h3" size={typography.title.fontSize + 1} className="card-title">
                  {view.sabbath.lessonTitle}
                </MixedText>
                <div className="sabbath-meta">
                  <span><Icon name="calendar" size={14} /> Lesson {view.sabbath.lessonKey}</span>
                  <span>{formatDate(view.sabbath.start)} – {formatDate(view.sabbath.end)}</span>
                </div>
              </Link>
            ) : (
              <div className="card skeleton-card">The latest quarter will appear here.</div>
            )}
          </section>

          <section className="section">
            <div className="section-head">
              <MixedText as="h2" size={typography.h2.fontSize}>Monthly Magazine</MixedText>
              <Link to="/home/magazines/" className="section-link">All issues</Link>
            </div>
            {view?.magazine ? (
              <div className="card magazine-card">
                <div className="magazine-cover" aria-hidden="true">
                  <Icon name="book-open" size={30} />
                </div>
                <div className="magazine-info">
                  <MixedText as="h3" size={typography.title.fontSize}>{view.magazine.title_tamil}</MixedText>
                  <span className="magazine-sub">{view.magazine.title_english}</span>
                  <span className="magazine-date">{formatDate(view.magazine.date_val)}</span>
                </div>
                <a
                  className="btn btn-primary btn-small"
                  href={view.magazine.pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open PDF <Icon name="external" size={14} />
                </a>
              </div>
            ) : (
              <div className="card skeleton-card">Magazines will appear here.</div>
            )}
          </section>

          {canOfferInstall && (
            <section className="section">
              <div className="section-head">
                <MixedText as="h2" size={typography.h2.fontSize}>{installLang === 'ta' ? 'ஆஃப்லைனுக்காக நிறுவுங்கள்' : 'Install for Offline Use'}</MixedText>
                <button type="button" className="lang-toggle-btn" onClick={() => setInstallLang(installLang === 'en' ? 'ta' : 'en')}>
                  {installLang === 'ta' ? 'English' : 'தமிழ்'}
                </button>
              </div>
              <div className="card" style={{ display: 'grid', gap: '12px' }}>
                <div>
                  <strong style={{ display: 'block', marginBottom: '4px' }}>{installLang === 'ta' ? '1. iPhone (Safari)' : '1. iPhone (Safari)'}</strong>
                  {installLang === 'ta' ? (
                    <p className="about-copy" style={{ margin: 0 }}>Safari-யில் <strong>Share</strong> → <strong>Add to Home Screen</strong> → <strong>Add</strong>. பிறகு ஒருமுறை இணையத்தில் திறந்தால் உள்ளடக்கம் ஆஃப்லைனுக்கு சேமிக்கப்படும்.</p>
                  ) : (
                    <p className="about-copy" style={{ margin: 0 }}>In Safari tap <strong>Share</strong> → <strong>Add to Home Screen</strong> → <strong>Add</strong>. Then open once online so content is saved for offline use.</p>
                  )}
                </div>
                <div>
                  <strong style={{ display: 'block', marginBottom: '4px' }}>{installLang === 'ta' ? '2. Android Phone' : '2. Android Phone'}</strong>
                  {installLang === 'ta' ? (
                    <p className="about-copy" style={{ margin: 0 }}>முழு அம்சங்கள் மற்றும் புதுப்பிப்புகளுக்காக Play Store-இல் எங்கள் செயலியைப் பதிவிறக்க பரிந்துரைக்கிறோம்.</p>
                  ) : (
                    <p className="about-copy" style={{ margin: 0 }}>For full features and updates, we recommend downloading our Android app from the Play Store.</p>
                  )}
                  <a className="btn btn-primary btn-small" style={{ marginTop: '8px', width: 'fit-content' }} href={playStoreUrl} target="_blank" rel="noopener noreferrer">
                    {installLang === 'ta' ? 'Play Store-இல் பெறுங்கள்' : 'Get it on Play Store'}
                  </a>
                </div>
              </div>
            </section>
          )}

          <section className="section">
            <div className="section-head">
              <MixedText as="h2" size={typography.h2.fontSize}>EGW Books</MixedText>
              <Link to="/books/" className="section-link">All books</Link>
            </div>
            <Link to="/books/" className="card magazine-card">
              <div className="magazine-cover" aria-hidden="true">
                <Icon name="books" size={30} />
              </div>
              <div className="magazine-info">
                <MixedText as="h3" size={typography.title.fontSize}>Ellen G. White Library</MixedText>
                <span className="magazine-sub">30 Tamil books for reading and download</span>
                <span className="magazine-date">Steps to Christ, Desire of Ages, etc.</span>
              </div>
              <span className="read-more">Browse books <Icon name="arrow-up" size={14} className="rot-45" /></span>
            </Link>
          </section>

          <section className="playstore-promo">
            <div className="playstore-promo-icon"><Icon name="download" size={20} /></div>
            <div className="playstore-promo-copy">
              <strong>{installLang === 'ta' ? 'முழு அம்சங்களைப் பெறுங்கள்' : 'Unlock full features'}</strong>
              <span>
                {installLang === 'ta'
                  ? 'Play Store-இல் எங்கள் Android செயலியைப் பதிவிறக்கி புதுப்பிப்புகளையும் முழு அனுபவத்தையும் பெறுங்கள்.'
                  : 'Download our Android app on the Play Store for updates and the full experience.'}
              </span>
            </div>
            <a className="btn btn-primary btn-small" href={playStoreUrl} target="_blank" rel="noopener noreferrer">
              {installLang === 'ta' ? 'Play Store-இல் பெறுங்கள்' : 'Get on Play Store'}
            </a>
          </section>
        </div>
      </main>
      <footer className="home-footer">
        <span>Adventist Tamil Tool</span>
        <span className="dot">·</span>
        <Link to="/home/about/">About</Link>
        <span className="dot">·</span>
        <Link to="/home/settings/">Settings</Link>
      </footer>
    </div>
  );
}
