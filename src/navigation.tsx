import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Brand } from './Brand';
import { Sun, Moon, ArrowLeftRight, Binary, CirclePlus, CircleMinus, X, FlipHorizontal2, ToggleLeft, ToggleRight, Braces, ArrowLeftToLine, ArrowRightToLine, ArrowBigLeftDash, ArrowBigRightDash, RotateCcw, RotateCw, CircuitBoard, UnfoldHorizontal, FoldHorizontal, Split, Merge, Slash, EqualNot, Menu, ChevronRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
export type Page = { id: string; title: string; vi: string; icon: LucideIcon };
export const groups: { title: string; pages: Page[] }[] = [
  { title: 'NUMBER SYSTEM', pages: [{ id: 'converter', title: 'Base Converter', vi: 'Chuyển đổi hệ cơ số', icon: ArrowLeftRight }, { id: 'signed', title: 'Signed & Unsigned', vi: 'Biểu diễn số nguyên', icon: Binary }, { id: 'floating', title: 'Floating Point', vi: 'Biểu diễn dấu chấm động', icon: CircuitBoard }] },
  { title: 'ARITHMETIC', pages: [{ id: 'add', title: 'Binary Addition', vi: 'Phép cộng nhị phân', icon: CirclePlus }, { id: 'subtract', title: 'Binary Subtraction', vi: 'Phép trừ nhị phân', icon: CircleMinus }, { id: 'multiply', title: 'Binary Multiplication', vi: 'Phép nhân nhị phân', icon: X }] },
  { title: 'BIT REPRESENTATION', pages: [{ id: 'ones', title: "One’s Complement", vi: 'Biểu diễn bù 1', icon: FlipHorizontal2 }, { id: 'twos', title: "Two’s Complement", vi: 'Biểu diễn bù 2', icon: ToggleRight }, { id: 'inversion', title: 'Bit Inversion', vi: 'Đảo bit', icon: ToggleLeft }] },
  { title: 'BITWISE OPERATIONS', pages: [{ id: 'AND', title: 'AND', vi: 'Phép hội bit', icon: Merge }, { id: 'OR', title: 'OR', vi: 'Phép tuyển bit', icon: Split }, { id: 'XOR', title: 'XOR', vi: 'Phép tuyển loại trừ', icon: UnfoldHorizontal }, { id: 'NOT', title: 'NOT', vi: 'Phép phủ định bit', icon: Slash }, { id: 'NAND', title: 'NAND', vi: 'Phủ định AND', icon: FoldHorizontal }, { id: 'NOR', title: 'NOR', vi: 'Phủ định OR', icon: Braces }, { id: 'XNOR', title: 'XNOR', vi: 'Phủ định XOR', icon: EqualNot }] },
  { title: 'BIT SHIFT', pages: [{ id: 'LSL', title: 'Logical Shift Left', vi: 'Dịch trái logic', icon: ArrowLeftToLine }, { id: 'LSR', title: 'Logical Shift Right', vi: 'Dịch phải logic', icon: ArrowRightToLine }, { id: 'ASL', title: 'Arithmetic Shift Left', vi: 'Dịch trái số học', icon: ArrowBigLeftDash }, { id: 'ASR', title: 'Arithmetic Shift Right', vi: 'Dịch phải số học', icon: ArrowBigRightDash }, { id: 'ROL', title: 'Rotate Left', vi: 'Quay vòng trái', icon: RotateCcw }, { id: 'ROR', title: 'Rotate Right', vi: 'Quay vòng phải', icon: RotateCw }] },
];
export const pages = groups.flatMap(g => g.pages);
// Each route has a stable accent, with a darker counterpart for light mode.
const pageAccents: Record<string, [string, string]> = {
  converter: ['#38BDF8', '#0676A5'], signed: ['#A78BFA', '#7754B4'], floating: ['#22D3EE', '#087887'],
  add: ['#34D399', '#087955'], subtract: ['#FBBF24', '#916600'], multiply: ['#FB923C', '#A84C08'],
  ones: ['#C4B5FD', '#7353A6'], twos: ['#E879F9', '#A124B0'], inversion: ['#F9A8D4', '#AA3575'],
  AND: ['#60A5FA', '#2463B4'], OR: ['#4ADE80', '#19743A'], XOR: ['#FACC15', '#866800'],
  NOT: ['#F472B6', '#B52D70'], NAND: ['#2DD4BF', '#087C70'], NOR: ['#A3E635', '#527911'], XNOR: ['#C084FC', '#8B3AB9'],
  LSL: ['#7DD3FC', '#28769A'], LSR: ['#5EEAD4', '#24776D'], ASL: ['#FDBA74', '#9C5B16'],
  ASR: ['#FDA4AF', '#AF3A53'], ROL: ['#818CF8', '#5754BF'], ROR: ['#D8B4FE', '#9055B5'],
};
export function pageAccentStyle(id: string): CSSProperties {
  const [dark, light] = pageAccents[id] || pageAccents.converter;
  return { '--page-accent-dark': dark, '--page-accent-light': light } as CSSProperties;
}
export function Sidebar({ dark, onToggleTheme, active, onChange, collapsed, onCollapse, mobile, onMobile }: { dark: boolean; onToggleTheme: () => void; active: string; onChange: (s: string) => void; collapsed: boolean; onCollapse: () => void; mobile: boolean; onMobile: () => void }) {
  const [folded, setFolded] = useState<string[]>([]);
  const [hint, setHint] = useState<{ label: string; top: number } | null>(null);
  function showHint(button: HTMLButtonElement, label: string) {
    if (!collapsed || mobile) return;
    const rect = button.getBoundingClientRect();
    setHint({ label, top: rect.top + rect.height / 2 });
  }
  const nav = useRef<HTMLElement>(null), indicator = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = nav.current, marker = indicator.current;
    if (!element || !marker) return;
    const update = () => {
      const button = element.querySelector<HTMLElement>(`[data-page="${active}"]`);
      if (button) { marker.style.opacity = button.closest(".group-items")?.clientHeight === 0 ? "0" : "1"; marker.style.transform = `translateY(${button.offsetTop}px)`; marker.style.height = `${button.offsetHeight}px`; }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.querySelectorAll(".group-items").forEach(group => observer.observe(group));
    document.fonts.ready.then(update);
    return () => observer.disconnect();
  }, [active, collapsed]);
  return <><button className={`sidebar-backdrop ${mobile ? 'visible' : ''}`} aria-label="Đóng menu" onClick={onMobile}/><aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobile ? 'mobile-open' : ''}`}><Brand onNavigate={() => onChange('converter')}/><nav onScroll={() => setHint(null)} ref={nav} aria-label="Công cụ"><span ref={indicator} className="active-indicator" style={pageAccentStyle(active)}/>{groups.map(g => <div className="nav-group" key={g.title}><button className="nav-heading" aria-expanded={!folded.includes(g.title)}
      onClick={() => setFolded(old => old.includes(g.title) ? old.filter(t => t !== g.title) : [...old, g.title])}>
      {g.title}<ChevronRight size={14}/>
    </button>
    <div className="group-items"><div>{g.pages.map(p => <button title={collapsed ? undefined : p.vi}
      onMouseEnter={e => {
        const button = e.currentTarget;
        nav.current?.style.setProperty('--hover-y', button.offsetTop + 'px');
        showHint(button, p.title);
      }}
      onFocus={e => showHint(e.currentTarget, p.title)}
      onMouseLeave={() => setHint(null)} onBlur={() => setHint(null)}
      aria-label={p.title} aria-current={active === p.id ? 'page' : undefined} className={`nav-item ${active === p.id ? 'active' : ''}`} style={pageAccentStyle(p.id)} data-page={p.id} key={p.id} onClick={() => onChange(p.id)}><p.icon size={18}/><span>{p.title}</span>{active === p.id && <ChevronRight className="nav-chevron" size={14}/>}</button>)}</div></div></div>)}</nav>
    <button className="collapse-button" onClick={() => { setHint(null); onCollapse(); }}
      aria-expanded={!collapsed} aria-label={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}>
      <ChevronRight size={16}/>
    </button>
    <div className="sidebar-footer">
      <button className="theme-button" role="switch" aria-checked={dark} aria-label="Chế độ tối"
        title={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'} onClick={onToggleTheme}>
        <span className="theme-label">Chế độ tối</span>
        <span className="theme-track" aria-hidden="true"><Sun size={14}/><Moon size={14}/></span>
      </button>
    </div>
  </aside>
  {collapsed && hint && <span aria-hidden="true" key={hint.label} className="nav-hint" style={{ top: hint.top }}>{hint.label}</span>}</>;
}
export function MobileMenu({ onClick, expanded }: { onClick: () => void; expanded: boolean }) { return <button className="icon-button mobile-menu" aria-label="Mở menu" aria-expanded={expanded} onClick={onClick}><Menu size={20}/></button>; }
