import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight, ChevronDown, FolderDown, Gift, Globe, KeyRound, Layers,
  LogOut, Menu, MessageCircle, Moon, ShieldCheck, Smartphone, Sun, UserPlus,
  UserRound, Wallet, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from './logo';
import { useSession } from './session';
import { accountLinks } from './account-layout';
import { categories, money, whatsapp } from '@/lib/marketplace';
import { accountQuery } from '@/lib/queries';
import { ProductArt } from './product-art';
import { AuthDialog } from './auth-dialog';

const categoryIcons = [Smartphone, KeyRound, Layers, FolderDown];
const drawerTools = ['TSM', 'UnlockTool', 'Chimera', 'Phoenix'];

export function Header() {
  const { user, signOut } = useSession();
  const { data } = useQuery({ ...accountQuery, enabled: !!user });
  const [drawer, setDrawer] = useState(false);
  const [account, setAccount] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(null);
  const [dark, setDark] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => { document.documentElement.classList.toggle('dark', dark); }, [dark]);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 18);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  useEffect(() => {
    if (!drawer) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function close(event: KeyboardEvent) { if (event.key === 'Escape') setDrawer(false); }
    window.addEventListener('keydown', close);
    return () => { document.body.style.overflow = old; window.removeEventListener('keydown', close); };
  }, [drawer]);
  useEffect(() => {
    if (!account) return;
    function outside(event: PointerEvent) { if (!accountRef.current?.contains(event.target as Node)) setAccount(false); }
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') setAccount(false); }
    document.addEventListener('pointerdown', outside);
    window.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); window.removeEventListener('keydown', escape); };
  }, [account]);

  function openAuth(mode: 'login' | 'register') {
    setDrawer(false);
    setAccount(false);
    setAuthMode(mode);
  }

  return (
    <>
      <div className="topbar"><div className="container"><span><i className="status-dot" /> Professional GSM services. Worldwide.</span><span className="topbar-right"><ShieldCheck size={11} /> Secure orders<span> • </span><Link to="/support">Need help? Contact support<ArrowRight size={11} /></Link></span></div></div>
      <motion.header className={`navbar ${scrolled ? 'navbar-scrolled' : ''}`} initial={reduced ? false : { y: -18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}>
        <div className="container nav-inner">
          <Link to="/" aria-label="TECHFIXUNLOCKER HUB home"><Logo /></Link>
          <nav className="desktop-nav" aria-label="Services">
            {categories.map((category, index) => {
              const Icon = categoryIcons[index] ?? Smartphone;
              return <Link key={category.id} to="/services" search={{ category: category.id }} className={`nav-category nav-category-${category.id}`}><Icon />{category.name}</Link>;
            })}
          </nav>
          <span className="nav-spacer" />
          <div className="nav-actions">
            <span className="nav-language" title="English"><span className="language-flag" aria-hidden="true">🇹🇿</span><strong>EN</strong><ChevronDown /></span>
            <Button className="nav-icon nav-theme" variant="ghost" size="icon" onClick={() => setDark(!dark)} title={dark ? 'Light theme' : 'Dark theme'} aria-label={dark ? 'Light theme' : 'Dark theme'}>{dark ? <Sun /> : <Moon />}</Button>
            <span className="nav-currency">TZS</span>
            {user && <Button asChild className="nav-icon nav-referral" variant="ghost" size="icon" title="Referral"><Link to="/referral" aria-label="Referral"><Gift /></Link></Button>}
            {user ? (
              <div className="account-menu" ref={accountRef}>
                <Button className="outline-dark nav-login" onClick={() => setAccount(!account)} aria-expanded={account} aria-haspopup="menu"><UserRound /><span className="account-name">{data?.profile?.display_name ?? 'My account'}</span><span className="nav-balance">{money(data?.wallet?.available ?? 0)}</span><ChevronDown /></Button>
                <AnimatePresence>{account && <motion.div className="account-dropdown" role="menu" initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.2 }}>
                  {accountLinks.map(({ to, name, Icon }) => <Link to={to} key={to} role="menuitem" className={to === '/wallet' ? 'account-wallet' : ''} onClick={() => setAccount(false)}><Icon />{name}{to === '/wallet' && <span>TZS</span>}</Link>)}
                  {data?.isAdmin && <Link to="/admin" role="menuitem" onClick={() => setAccount(false)}><ShieldCheck />Administration</Link>}
                  <Button variant="ghost" role="menuitem" onClick={() => { setAccount(false); void signOut(); }}><LogOut />Sign out</Button>
                </motion.div>}</AnimatePresence>
              </div>
            ) : (
              <div className="guest-actions">
                <Button className="outline-dark nav-login" onClick={() => openAuth('login')}><UserRound />Login</Button>
                <Button className="nav-register" onClick={() => openAuth('register')}><UserPlus />Register</Button>
              </div>
            )}
            <Button className="mobile-menu nav-icon" variant="ghost" size="icon" onClick={() => setDrawer(true)} aria-label="Open menu"><motion.span animate={drawer ? { rotate: 90 } : { rotate: 0 }}><Menu /></motion.span></Button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>{drawer && <>
        <motion.div className="mobile-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
        <motion.aside role="dialog" aria-modal="true" aria-label="Navigation menu" className="mobile-drawer" initial={{ x: reduced ? 0 : 440 }} animate={{ x: 0 }} exit={{ x: reduced ? 0 : 440 }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}>
          <div className="drawer-circuit" aria-hidden="true"><i /><i /></div>
          <div className="drawer-top">
            <span className="drawer-title">Menu<small>{user ? data?.profile?.display_name ?? 'MY ACCOUNT' : 'YOUR GSM SERVICES. FASTER.'}</small></span>
            <Button autoFocus variant="outline" size="icon" onClick={() => setDrawer(false)} aria-label="Close menu"><X /></Button>
          </div>
          {user && <div className="drawer-balance"><Wallet /><div><span>AVAILABLE BALANCE</span><strong>{money(data?.wallet?.available ?? 0)}</strong></div></div>}
          <div className="drawer-services">
            <h4>SERVICES</h4>
            {categories.map((category, index) => {
              const Icon = categoryIcons[index] ?? Smartphone;
              return <Link to="/services" search={{ category: category.id }} key={category.id} onClick={() => setDrawer(false)}><span className="drawer-service-icon"><Icon /></span><span>{category.name}</span><ArrowRight /></Link>;
            })}
          </div>
          <div className="drawer-tool-cloud" aria-label="Popular GSM tools">
            {drawerTools.map((tool, index) => <Link to="/services" search={{ q: tool }} key={tool} onClick={() => setDrawer(false)} className={`drawer-tool drawer-tool-${index + 1}`}><ProductArt brand={tool} small /><span>{tool === 'TSM' ? 'TSM Tool' : tool}</span></Link>)}
          </div>
          <Link className="drawer-support" to="/support" onClick={() => setDrawer(false)}>
            <span className="drawer-support-icon"><MessageCircle /></span>
            <span className="drawer-support-copy"><strong>Need help?</strong><small>Chat with our support team</small></span>
            <ArrowRight />
          </Link>
          {user ? (
            <div className="drawer-section drawer-account"><h4>MY ACCOUNT</h4>{accountLinks.map(({ to, name, Icon }) => <Link key={to} to={to} className={to === '/wallet' ? 'drawer-wallet' : ''} onClick={() => setDrawer(false)}><Icon />{name}<ArrowRight /></Link>)}</div>
          ) : (
            <div className="drawer-auth-actions"><Button variant="outline" onClick={() => openAuth('login')}><UserRound />Login</Button><Button onClick={() => openAuth('register')}><UserPlus />Register</Button></div>
          )}
          <div className="drawer-preferences"><span><Globe />TZS</span><span><span className="language-flag" aria-hidden="true">🇹🇿</span>EN</span><Button variant="outline" size="icon" onClick={() => setDark(!dark)} aria-label={dark ? 'Use light theme' : 'Use dark theme'}>{dark ? <Sun /> : <Moon />}</Button></div>
          {user && <Button variant="outline" onClick={() => { setDrawer(false); void signOut(); }}><LogOut />Sign out</Button>}
        </motion.aside>
      </>}</AnimatePresence>
      <AuthDialog mode={authMode} onModeChange={setAuthMode} onClose={() => setAuthMode(null)} />
    </>
  );
}

export function Footer() {
  return (
    <>
      <div className="tool-strip"><div className="container"><div><h4>Your professional GSM toolkit</h4><p>Licenses, activations and rentals. All in one place.</p></div><div className="tool-brands">{['UnlockTool', 'CHIMERA', 'DFT PRO', 'TSM', 'PHOENIX', 'EFT'].map((name) => <Link to="/services" search={{ q: name }} key={name}>{name}</Link>)}</div></div></div>
      <footer className="footer"><div className="container"><div className="footer-grid">
        <div className="footer-brand"><Logo /><p>YOUR GSM SERVICES. FASTER.</p><a className="footer-contact" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer"><MessageCircle size={15} />+255 772 940 535</a><Link className="footer-contact" to="/support"><ShieldCheck size={15} />Customer support</Link></div>
        <div><h4>Our services</h4><div className="footer-links">{categories.map((category) => <Link to="/services" search={{ category: category.id }} key={category.id}>{category.name}</Link>)}</div></div>
        <div><h4>Your account</h4><div className="footer-links">{accountLinks.slice(0, 7).map((link) => <Link to={link.to} key={link.to}>{link.name}</Link>)}</div></div>
        <div><h4>Support & legal</h4><div className="footer-links"><Link to="/support">Contact & FAQ</Link><Link to="/demo">Explore account demo</Link><a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">WhatsApp support</a>{['terms', 'privacy', 'refund', 'delivery'].map((policy) => <Link key={policy} to="/legal/$policy" params={{ policy }}>{({ terms: 'Terms of Service', privacy: 'Privacy Policy', refund: 'Refund Policy', delivery: 'Delivery Policy' } as Record<string, string>)[policy]}</Link>)}</div></div>
      </div><div className="footer-bottom"><span>© {new Date().getFullYear()} TECHFIXUNLOCKER HUB. All rights reserved.</span><span>Secure payments · Tracked orders · Professional support</span><span>🇹🇿 Tanzania · English · TZS</span></div></div></footer>
      <a className="whatsapp-float" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" aria-label="WhatsApp support" title="WhatsApp support"><MessageCircle size={25} /></a>
    </>
  );
}
