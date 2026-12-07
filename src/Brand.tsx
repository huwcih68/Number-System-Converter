/** Shared wordmark and SVG mark; the same asset also serves as the favicon. */
export function Brand({ onNavigate, compact = false }: { onNavigate: () => void; compact?: boolean }) {
  return <a className={`brand${compact ? ' brand-compact' : ''}`} href="#converter" onClick={event => { event.preventDefault(); onNavigate(); }} aria-label="BitLab, về Base Converter" title="BitLab">
    <span className="brand-mark"><img src={`${import.meta.env.BASE_URL}favicon.svg`} width="40" height="40" alt="" aria-hidden="true"/></span>
    <span className="brand-text"><strong><span className="brand-bit">Bit</span><span className="brand-lab">Lab</span></strong></span>
  </a>;
}
