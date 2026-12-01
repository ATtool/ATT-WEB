import React, { useCallback, useMemo, useState } from 'react';
import Page from '../components/Page.jsx';
import MixedText from '../components/MixedText.jsx';
import Icon from '../components/Icon.jsx';
import { Loading } from '../components/States.jsx';
import { loadMagazines, useLiveGist } from '../data/api.js';
import { formatDate } from '../lib/dates.js';
import { withBase } from '../lib/paths.js';
import { useMeta } from '../lib/useMeta.js';
import { useChrome } from '../context/ChromeContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

const isValidMagazines = (payload) => Boolean(payload && Array.isArray(payload.magazines));

export default function Magazines() {
  const validate = useCallback(isValidMagazines, []);
  const { data, syncing, refresh } = useLiveGist('magazines', loadMagazines, validate);
  const { showToast } = useChrome();
  const { typography } = useSettings();
  const [year, setYear] = useState('All');

  useMeta(
    'சிட்டுக்குருவி — Tamil Adventist Monthly Magazine | Adventist Tamil Tool',
    'Read சிட்டுக்குருவி (Chittukkuruvi) monthly Tamil Adventist magazines and open each issue as a PDF.'
  );

  const magazines = useMemo(
    () =>
      [...(data?.magazines || [])].sort((a, b) => String(b.date_val).localeCompare(String(a.date_val))),
    [data]
  );

  const latestMag = magazines[0] || null;
  const years = useMemo(
    () => [...new Set(magazines.map((item) => String(item.date_val || '').slice(0, 4)).filter(Boolean))],
    [magazines]
  );

  const listItems = useMemo(() => {
    if (year === 'All') {
      return magazines.slice(1);
    }
    return magazines.filter((item) => String(item.date_val).startsWith(year));
  }, [magazines, year]);

  const onRefresh = async () => {
    const ok = await refresh();
    showToast(ok ? 'Magazines updated from Gist' : 'Could not reach Gist — using saved data');
  };

  return (
    <Page
      title="சிட்டுக்குருவி"
      eyebrow="மாத இதழ் · Monthly Magazine"
      backFallback="/"
      actions={
        <button
          type="button"
          className="icon-btn"
          aria-label="Sync magazines from Gist"
          disabled={syncing}
          onClick={onRefresh}
        >
          <Icon name="refresh" className={syncing ? 'spin' : ''} />
        </button>
      }
    >
      <section className="card mag-branding-card" aria-label="சிட்டுக்குருவி Magazine Information">
        <div className="mag-brand-row">
          <img
            src={withBase('icons/sparrow-logo.png')}
            alt="சிட்டுக்குருவி"
            width="84"
            height="84"
            className="mag-brand-logo"
          />
          <div className="mag-brand-info">
            <span className="font-num">
              <MixedText as="h2" size={typography.display.fontSize} className="mag-brand-title">
                சிட்டுக்குருவி
              </MixedText>
            </span>
            <MixedText as="div" size={typography.body.fontSize} className="mag-brand-sub">
              ( மாத இதழ் )
            </MixedText>
            <MixedText as="div" size={typography.body.fontSize} className="mag-brand-tagline">
              இது பரலோகம் செல்ல வழி
            </MixedText>
            {magazines.length > 0 && (
              <div className="mag-issue-pill">
                <Icon name="library" size={13} />
                <MixedText size={typography.caption.fontSize}>
                  {magazines.length} issues archived
                </MixedText>
              </div>
            )}
          </div>
        </div>

        <div className="mag-author-block">
          <MixedText as="div" size={typography.body.fontSize} className="mag-editor-line">
            ஆசிரியர் : ஆலன் அன்பரசன்
          </MixedText>
          <MixedText as="p" size={typography.subtext.fontSize} className="mag-publisher-text">
            Published by
            <br />
            Danny’s Publications on behalf of
            <br />
            God is Judge Ministries
            <br />
            18/9B1-5, Citadel, 2nd floor, Mahatma Gandhi road,
            <br />
            Municipal colony, Punnai nagar,
            <br />
            Nagercoil – 629004.
            <br />
            Ph : 8904072759
          </MixedText>
          <a
            className="mag-whatsapp-btn"
            href="https://api.whatsapp.com/send/?phone=918904072759&text&type=phone_number&app_absent=0"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="whatsapp" size={19} />
            <MixedText size={typography.body.fontSize}>தொடர்பு கொள்ள</MixedText>
          </a>
        </div>
      </section>

      {!data && <Loading label="Loading magazines…" />}

      {latestMag && (
        <section className="mag-latest-wrap" aria-label="Latest issue">
          <div className="mag-latest-label-row">
            <span className="mag-latest-dot" aria-hidden="true" />
            <MixedText size={typography.caption.fontSize} className="mag-latest-label">
              LATEST ISSUE
            </MixedText>
          </div>
          <a
            className="magazine-row card mag-latest-card"
            href={latestMag.pdf_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => showToast('Opening the PDF in a new tab…')}
          >
            <span className="magazine-thumb" aria-hidden="true">
              <Icon name="book-open" size={24} />
            </span>
            <span className="magazine-row-info">
              <span className="magazine-row-top">
                <MixedText as="span" size={17} className="magazine-row-title">
                  {latestMag.title_tamil}
                </MixedText>
                <span className="badge-latest">Latest</span>
              </span>
              <span className="magazine-row-en">{latestMag.title_english}</span>
              <span className="magazine-row-date">{formatDate(latestMag.date_val)}</span>
            </span>
            <Icon name="external" size={18} />
          </a>
        </section>
      )}

      {years.length > 1 && (
        <div className="chip-row year-row">
          <button type="button" className={`chip ${year === 'All' ? 'active' : ''}`} onClick={() => setYear('All')}>
            All years
          </button>
          {years.map((value) => (
            <button
              key={value}
              type="button"
              className={`chip ${year === value ? 'active' : ''}`}
              onClick={() => setYear(value)}
            >
              {value}
            </button>
          ))}
        </div>
      )}

      <div className="magazine-list">
        {listItems.map((item) => (
          <a
            key={item.id}
            className="magazine-row card"
            href={item.pdf_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => showToast('Opening the PDF in a new tab…')}
          >
            <span className="magazine-thumb" aria-hidden="true">
              <Icon name="book-open" size={24} />
            </span>
            <span className="magazine-row-info">
              <span className="magazine-row-top">
                <MixedText as="span" size={16} className="magazine-row-title">
                  {item.title_tamil}
                </MixedText>
                {latestMag && item.id === latestMag.id && <span className="badge-latest">Latest</span>}
              </span>
              <span className="magazine-row-en">{item.title_english}</span>
              <span className="magazine-row-date">{formatDate(item.date_val)}</span>
            </span>
            <Icon name="external" size={18} />
          </a>
        ))}
      </div>

      {data && year !== 'All' && listItems.length === 0 && (
        <p className="muted center">No magazines for this year.</p>
      )}

      <div className="info-note">
        <Icon name="info" size={17} />
        <p>Magazines open as PDFs in your browser. An internet connection is required to read them.</p>
      </div>
    </Page>
  );
}
