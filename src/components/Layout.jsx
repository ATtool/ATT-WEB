import React from 'react';
import Icon from './Icon.jsx';
import MixedText from './MixedText.jsx';
import { Link, useRoute } from '../router.jsx';
import { withBase } from '../lib/paths.js';
import { useChrome } from '../context/ChromeContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

const PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.adventisttamiltool.adventisttamiltool&pcampaignid=web_share';

const DRAWER_LINKS = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/songs/', label: 'Songs', icon: 'music' },
  { to: '/books/', label: 'Books', icon: 'books' },
  { to: '/home/manna/', label: "Today's Manna", icon: 'sun' },
  { to: '/home/sabbath-school/', label: 'Sabbath School', icon: 'book-open' },
  { to: '/home/magazines/', label: 'Magazines', icon: 'list' },
  { to: '/home/settings/', label: 'Settings', icon: 'settings' },
  { to: '/home/about/', label: 'About', icon: 'info' },
];

function Drawer() {
  const { drawerOpen, closeDrawer, install, canOfferInstall } = useChrome();
  const { isDark, toggleTheme } = useSettings();

  return (
    <div className={`drawer-root ${drawerOpen ? 'open' : ''}`} aria-hidden={!drawerOpen} inert={!drawerOpen}>
      <button type="button" className="drawer-backdrop" aria-label="Close menu" onClick={closeDrawer} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Menu">
        <div className="drawer-head">
          <img src={withBase('icons/logo-256.png')} alt="" width="46" height="46" className="drawer-logo" />
          <div>
            <div className="drawer-title">Adventist Tamil Tool</div>
            <div className="drawer-sub">Songs · Home · Books</div>
          </div>
          <button type="button" className="icon-btn drawer-close" aria-label="Close menu" onClick={closeDrawer}>
            <Icon name="close" />
          </button>
        </div>

        <nav className="drawer-nav">
          {DRAWER_LINKS.map((item) => (
            <Link key={item.to} to={item.to} className="drawer-link" onClick={closeDrawer}>
              <Icon name={item.icon} size={20} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="drawer-footer">
          <button type="button" className="drawer-action" onClick={toggleTheme}>
            <Icon name={isDark ? 'sun' : 'moon'} size={20} />
            <span>{isDark ? 'Light theme' : 'Dark theme'}</span>
          </button>
          {canOfferInstall && (
            <button type="button" className="drawer-action" onClick={() => { closeDrawer(); install(); }}>
              <Icon name="download" size={20} />
              <span>How to install<small>iPhone &amp; Android steps</small></span>
            </button>
          )}
          <a
            className="drawer-action drawer-action-promo"
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={closeDrawer}
          >
            <Icon name="download" size={20} />
            <span>Unlock full features<small>Download our app on Play Store</small></span>
          </a>
          <div className="drawer-version">Offline PWA · v1.0.0</div>
        </div>
      </aside>
    </div>
  );
}

function TopNav() {
  const route = useRoute();
  const { isDark, toggleTheme } = useSettings();
  const { install, canOfferInstall } = useChrome();

  const isHomeActive = route.name === 'home';
  const isSongsActive = ['songs', 'zion', 'zionCategory', 'thirumarai', 'thirumaraiList', 'song'].includes(route.name);
  const isBooksActive = ['books', 'book'].includes(route.name);
  const isMannaActive = ['mannaList', 'manna'].includes(route.name);
  const isSabbathActive = ['sabbathList', 'sabbathLesson', 'sabbathDay'].includes(route.name);
  const isMagazinesActive = route.name === 'magazines';
  const isSettingsActive = route.name === 'settings';
  const isAboutActive = route.name === 'about';

  return (
    <header className="top-nav" aria-label="Desktop and tablet navigation">
      <div className="top-nav-inner">
        <Link to="/" className="top-nav-brand">
          <img src={withBase('icons/logo-256.png')} alt="" width="36" height="36" className="top-nav-logo" />
          <div className="top-nav-brand-text">
            <span className="top-nav-brand-title">Adventist Tamil Tool</span>
          </div>
        </Link>

        <nav className="top-nav-links">
          <Link to="/" className={`top-nav-link ${isHomeActive ? 'active' : ''}`}>
            <Icon name="home" size={18} />
            <span>Home</span>
          </Link>
          <Link to="/songs/" className={`top-nav-link ${isSongsActive ? 'active' : ''}`}>
            <Icon name="music" size={18} />
            <span>Songs</span>
          </Link>
          <Link to="/books/" className={`top-nav-link ${isBooksActive ? 'active' : ''}`}>
            <Icon name="books" size={18} />
            <span>Books</span>
          </Link>
          <Link to="/home/manna/" className={`top-nav-link ${isMannaActive ? 'active' : ''}`}>
            <Icon name="sun" size={18} />
            <span>Today's Manna</span>
          </Link>
          <Link to="/home/sabbath-school/" className={`top-nav-link ${isSabbathActive ? 'active' : ''}`}>
            <Icon name="book-open" size={18} />
            <span>Sabbath School</span>
          </Link>
          <Link to="/home/magazines/" className={`top-nav-link ${isMagazinesActive ? 'active' : ''}`}>
            <Icon name="list" size={18} />
            <span>Magazines</span>
          </Link>
        </nav>

        <div className="top-nav-actions">
          <button
            type="button"
            className="icon-btn top-nav-btn"
            title={isDark ? 'Switch to Light theme' : 'Switch to Dark theme'}
            aria-label={isDark ? 'Light theme' : 'Dark theme'}
            onClick={toggleTheme}
          >
            <Icon name={isDark ? 'sun' : 'moon'} size={19} />
          </button>
          {canOfferInstall && (
            <button
              type="button"
              className="btn btn-outline btn-small top-nav-install"
              onClick={install}
            >
              <Icon name="download" size={15} />
              <span>Install</span>
            </button>
          )}
          <Link
            to="/home/settings/"
            className={`icon-btn top-nav-btn ${isSettingsActive ? 'active' : ''}`}
            title="Settings"
            aria-label="Settings"
          >
            <Icon name="settings" size={19} />
          </Link>
          <Link
            to="/home/about/"
            className={`icon-btn top-nav-btn ${isAboutActive ? 'active' : ''}`}
            title="About"
            aria-label="About"
          >
            <Icon name="info" size={19} />
          </Link>
        </div>
      </div>
    </header>
  );
}

function BottomNav() {
  const route = useRoute();
  const songsActive = ['songs', 'zion', 'zionCategory', 'thirumarai', 'thirumaraiList', 'song'].includes(route.name);
  const homeActive =
    route.name === 'home' ||
    ['mannaList', 'manna', 'sabbathList', 'sabbathLesson', 'sabbathDay', 'magazines', 'settings', 'about'].includes(
      route.name
    );
  const booksActive = ['books', 'book'].includes(route.name);

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <Link to="/songs/" className={`tab ${songsActive ? 'active' : ''}`} aria-current={songsActive ? 'page' : undefined}>
        <Icon name="music" size={23} />
        <span>Songs</span>
      </Link>
      <Link to="/" className={`tab ${homeActive ? 'active' : ''}`} aria-current={homeActive ? 'page' : undefined}>
        <Icon name="home" size={23} />
        <span>Home</span>
      </Link>
      <Link to="/books/" className={`tab ${booksActive ? 'active' : ''}`} aria-current={booksActive ? 'page' : undefined}>
        <Icon name="books" size={23} />
        <span>Books</span>
      </Link>
    </nav>
  );
}

function InstallGuideModal() {
  const { installGuideOpen, setInstallGuideOpen } = useChrome();
  const [lang, setLang] = React.useState('en');
  if (!installGuideOpen) return null;
  const ta = lang === 'ta';

  return (
    <div className="modal-backdrop" role="presentation" onClick={() => setInstallGuideOpen(false)}>
      <div
        className="modal install-guide-modal"
        role="dialog"
        aria-modal="true"
        aria-label={ta ? 'நிறுவுவது எப்படி' : 'How to install'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <MixedText as="h2" size={22}>{ta ? 'நிறுவுவது எப்படி' : 'How to Install'}</MixedText>
          <div className="modal-head-actions">
            <button type="button" className="lang-toggle-btn" onClick={() => setLang(ta ? 'en' : 'ta')}>
              {ta ? 'English' : 'தமிழ்'}
            </button>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => setInstallGuideOpen(false)}>
              <Icon name="close" />
            </button>
          </div>
        </div>

        <div className="install-guide">
          <section className="install-guide-section">
            <h3 className="install-guide-title">{ta ? '1. ஐபோன் (Safari)' : '1. iPhone (Safari)'}</h3>
            <ol className="install-steps">
              <li>{ta ? <>Safari-இல் <strong>Share</strong> பொத்தானைத் தட்டவும்.</> : <>Tap the <strong>Share</strong> button in Safari.</>}</li>
              <li>{ta ? <>கீழே ஸ்க்ரோல் செய்து <strong>Add to Home Screen</strong> என்பதைத் தட்டவும்.</> : <>Scroll and tap <strong>Add to Home Screen</strong>.</>}</li>
              <li>{ta ? <><strong>Add</strong> என்பதைத் தட்டவும். பிறகு ஒருமுறை இணையத்தில் திறந்தால், உள்ளடக்கம் ஆஃப்லைனுக்காக சேமிக்கப்படும்.</> : <>Tap <strong>Add</strong>. Then open the app once while online so content is saved for offline use.</>}</li>
            </ol>
          </section>

          <section className="install-guide-section">
            <h3 className="install-guide-title">{ta ? '2. ஆண்ட்ராய்டு போன்' : '2. Android Phone'}</h3>
            <p className="modal-copy">
              {ta
                ? 'முழு அம்சங்கள் மற்றும் புதுப்பிப்புகளுக்காக Play Store-இல் எங்கள் செயலியைப் பதிவிறக்க பரிந்துரைக்கிறோம்.'
                : 'For full features and updates, we recommend downloading our app from the Play Store.'}
            </p>
            <a className="btn btn-primary install-guide-store" href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer">
              <Icon name="download" size={16} />
              <span>{ta ? 'Play Store-இல் பெறுங்கள்' : 'Get it on Play Store'}</span>
            </a>
            <p className="modal-copy install-guide-alt">
              {ta
                ? <>அல்லது browser மெனுவில் <strong>Add to Home screen / Install app</strong> என்பதைத் தேர்ந்தெடுத்து PWA-வாக நிறுவலாம்.</>
                : <>Or install as a PWA from your browser menu by choosing <strong>Add to Home screen / Install app</strong>.</>}
            </p>
          </section>
        </div>

        <button type="button" className="btn btn-ghost" onClick={() => setInstallGuideOpen(false)}>{ta ? 'மூடு' : 'Close'}</button>
      </div>
    </div>
  );
}

export default function Layout({ children }) {
  const { online, toast } = useChrome();
  return (
    <div className="app">
      <TopNav />
      <div className="app-frame">{children}</div>
      <BottomNav />
      <Drawer />
      <InstallGuideModal />
      {!online && (
        <div className="offline-pill" role="status">
          <Icon name="wifi-off" size={16} />
          <span>Offline — saved content</span>
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
