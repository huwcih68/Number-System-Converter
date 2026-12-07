import { lazy, Suspense, useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { Sidebar, MobileMenu, pages, groups, pageAccentStyle } from './navigation';
import { useStored } from './components';
import Converter from './pages/Converter';
import { Brand } from './Brand';

const Signed = lazy(() => import('./pages/Signed'));
const Floating = lazy(() => import('./pages/Floating'));
const Complement = lazy(() => import('./pages/Complement'));
const Workbench = lazy(() => import('./pages/Workbench'));

export default function App() {
  const initial = location.hash.slice(1);
  const [active, setActive] = useState(pages.some(p => p.id === initial) ? initial : 'converter');
  const [theme, setTheme] = useStored('theme', 'dark');
  const [collapsed, setCollapsed] = useStored('sidebar-collapsed', false);
  const [mobile, setMobile] = useState(false);
  const page = pages.find(p => p.id === active) || pages[0];
  const group = groups.find(g => g.pages.some(p => p.id === active))!;
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#141518' : '#F6F6F5');
  }, [theme]);
  useEffect(() => {
    const onHash = () => { const id = location.hash.slice(1); if (pages.some(p => p.id === id)) { setActive(id); setMobile(false); } };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMobile(false); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    if (!mobile) return;
    const viewport = matchMedia('(max-width:760px)');
    if (!viewport.matches) { setMobile(false); return; }
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnDesktop = () => { if (!viewport.matches) setMobile(false); };
    viewport.addEventListener('change', closeOnDesktop);
    return () => { document.body.style.overflow = previous; viewport.removeEventListener('change', closeOnDesktop); };
  }, [mobile]);
  const navigate = (id: string) => { setActive(id); location.hash = id; setMobile(false); window.scrollTo({ top: 0, behavior: 'instant' }); };
  const kind = group.title === 'ARITHMETIC' ? 'arithmetic' : group.title === 'BIT SHIFT' ? 'shift' : 'bitwise';
  return <div className={`app-shell ${collapsed ? 'nav-collapsed' : ''}`} style={pageAccentStyle(active)}>
    <a className="skip-link" href="#main">Đến nội dung chính</a>
    <Sidebar active={active} onChange={navigate} collapsed={collapsed} onCollapse={() => setCollapsed(!collapsed)} mobile={mobile} onMobile={() => setMobile(!mobile)}/>
    <div className="main-shell"><main id="main" tabIndex={-1}>
      <header className="page-heading"><div className="row"><MobileMenu expanded={mobile} onClick={() => setMobile(!mobile)}/><h1>{page.title}</h1></div>
        <div className="header-actions"><Brand compact onNavigate={() => navigate('converter')}/><button className="theme-button" aria-label={theme === 'dark' ? 'Chuyển Light mode' : 'Chuyển Dark mode'} title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>}<span>{theme === 'dark' ? 'Sáng' : 'Tối'}</span>
        </button></div>
      </header>
      <Suspense fallback={<p role="status" className="info-note">Đang mở công cụ…</p>}><div className="page-content" key={active} data-workspace={active}>
        {active === 'converter' ? <Converter/> : active === 'signed' ? <Signed/> : active === 'floating' ? <Floating/> : ['ones', 'twos', 'inversion'].includes(active) ? <Complement key={active} operation={active}/> : <Workbench key={active} operation={active} kind={kind}/>}
      </div></Suspense>
    </main></div>
  </div>;
}
