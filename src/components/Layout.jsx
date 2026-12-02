import React from 'react';
import Icon from './Icon.jsx';
import MixedText from './MixedText.jsx';
import { Link, useRoute } from '../router.jsx';
import { withBase } from '../lib/paths.js';
import { useChrome } from '../context/ChromeContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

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
              <span>Install app</span>
            </button>
          )}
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

function IosInstallModal() {
  const { iosHelp, setIosHelp } = useChrome();
  const [lang, setLang] = React.useState('en');
  if (!iosHelp) return null;
  const ta = lang === 'ta';

  return (
    <div className="modal-backdrop" role="presentation" onClick={() => setIosHelp(false)}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={ta ? 'ஐபோனில் நிறுவுங்கள்' : 'Install on iPhone'} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <MixedText as="h2" size={22}>{ta ? 'ஆஃப்லைனுக்காக நிறுவுங்கள்' : 'Install for Offline Use'}</MixedText>
          <div className="modal-head-actions">
            <button type="button" className="lang-toggle-btn" onClick={() => setLang(ta ? 'en' : 'ta')}>
              {ta ? 'English' : 'தமிழ்'}
            </button>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => setIosHelp(false)}>
              <Icon name="close" />
            </button>
          </div>
        </div>
        <p className="modal-copy">
          {ta
            ? 'Safari-யில் நேரடி install பொத்தான் காட்டாது. iPhone-ல் ஆஃப்லைனில் பயன்படுத்த Home Screen-ல் சேர்க்கவும்:'
            : 'Safari does not show an install button. Add the app to your Home Screen on iPhone for offline use:'}
        </p>
        <ol className="install-steps">
          <li>{ta ? <>Safari-யில் <strong>Share</strong> பொத்தானைத் தட்டவும்.</> : <>Tap the <strong>Share</strong> button in Safari.</>}</li>
          <li>{ta ? <>கீழே ஸ்க்ரோல் செய்து <strong>Add to Home Screen</strong> என்பதைத் தட்டவும்.</> : <>Scroll and tap <strong>Add to Home Screen</strong>.</>}</li>
          <li>{ta ? <><strong>Add</strong> என்பதைத் தட்டவும். பிறகு ஒருமுறை இணையத்தில் திறந்தால், பாடல்கள் மற்றும் உள்ளடக்கம் ஆஃப்லைனுக்காக சேமிக்கப்படும்.</> : <>Tap <strong>Add</strong>. Then open the app once while online so songs and content are saved for offline use.</>}</li>
        </ol>
        <button type="button" className="btn btn-primary" onClick={() => setIosHelp(false)}>{ta ? 'சரி' : 'Got it'}</button>
      </div>
    </div>
  );
}

function InstallPopup() {
  const { installPopupOpen, install, dismissInstallPopup, drawerOpen } = useChrome();
  const [lang, setLang] = React.useState('en');
  if (!installPopupOpen || drawerOpen) return null;
  const ta = lang === 'ta';

  return (
    <div
      className="install-popup"
      role="dialog"
      aria-modal="false"
      aria-labelledby="install-popup-title"
    >
      <img
        src={withBase('icons/icon-192.png')}
        alt=""
        width="48"
        height="48"
        className="install-popup-icon"
      />
      <div className="install-popup-body">
        <div className="install-popup-head">
          <div>
            <div id="install-popup-title" className="install-popup-title">
              {ta ? 'ஆஃப்லைனுக்காக நிறுவுங்கள்' : 'Install for Offline Use'}
            </div>
            <div className="install-popup-subtitle">iPhone &amp; Android</div>
          </div>
          <div className="install-popup-head-actions">
            <button type="button" className="lang-toggle-btn" onClick={() => setLang(ta ? 'en' : 'ta')}>
              {ta ? 'English' : 'தமிழ்'}
            </button>
            <button
              type="button"
              className="install-popup-close"
              aria-label="Close install notification"
              onClick={dismissInstallPopup}
            >
              <Icon name="close" size={18} />
            </button>
          </div>
        </div>

        <div className="install-popup-copy">
          {ta ? (
            <>
              <p><strong>Android:</strong> கீழே உள்ள <strong>Install</strong> பொத்தானைத் தட்டவும், அல்லது browser மெனுவில் <strong>Add to Home screen / Install app</strong> என்பதைத் தேர்வு செய்யவும்.</p>
              <p><strong>iPhone (Safari):</strong> <strong>Share</strong> பொத்தானைத் தட்டி, <strong>Add to Home Screen</strong> என்பதைத் தேர்வு செய்து, <strong>Add</strong> என்பதைத் தட்டவும்.</p>
              <p>நிறுவிய பின் ஒருமுறை இணையத்தில் திறந்தால், பாடல்கள், மன்னா, சப்பாத் பள்ளி போன்ற உள்ளடக்கம் ஆஃப்லைனிலும் கிடைக்கும்.</p>
            </>
          ) : (
            <>
              <p><strong>Android:</strong> Tap <strong>Install</strong> below, or use your browser menu and choose <strong>Add to Home screen / Install app</strong>.</p>
              <p><strong>iPhone (Safari):</strong> Tap <strong>Share</strong>, choose <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</p>
              <p>After installing, open the app once while online so songs, Manna, Sabbath School, and other content are saved for offline use.</p>
            </>
          )}
        </div>

        <div className="install-popup-actions">
          <button type="button" className="btn btn-primary install-popup-btn" onClick={install}>
            <Icon name="download" size={16} />
            <span>{ta ? 'நிறுவு' : 'Install'}</span>
          </button>
          <button type="button" className="install-popup-not-now" onClick={dismissInstallPopup}>
            {ta ? 'இப்போது இல்லை' : 'Not now'}
          </button>
        </div>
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
      <IosInstallModal />
      <InstallPopup />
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
