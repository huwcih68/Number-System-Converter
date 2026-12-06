import { useMemo, useState } from 'react';
import { RotateCcw, Shuffle, SlidersHorizontal, ChevronDown, Check } from 'lucide-react';
import { BASES, CopyButton, Panel, BitRow, Field, WidthSelect, useStored, ErrorMessage, SimulationControls, useSimulation, StepsView } from '../components';
import type { Base } from '../engine/types';
import { parseNumber, formatNumber, groupNumber, conversionSteps, rational } from '../engine/converter';
export default function Converter() {
  const [data, setData] = useStored('converter', { source: 10 as Base, input: '87.625' });
  const [precision, setPrecision] = useStored('precision', 16), [grouped, setGrouped] = useStored('grouped', false), [showSteps, setShowSteps] = useStored('show-steps', false), [width, setWidth] = useStored('converter-width', 8), [target, setTarget] = useStored<Base>('target-base', 2), [settings, setSettings] = useState(false);
  const calculated = useMemo(() => { try { return { value: parseNumber(data.input, data.source), error: '' }; } catch (e) { return { value: null, error: (e as Error).message }; } }, [data]);
  const value = calculated.value, abs = value ? value.n < 0n ? -value.n : value.n : 0n, whole = value ? abs / value.d : 0n;
  const actualWidth = Math.min(256, Math.max(width >= 2 && width <= 256 ? width : 8, whole.toString(2).length));
  const steps = useMemo(() => { try { return showSteps && value ? conversionSteps(data.input, data.source, target, precision) : []; } catch { return []; } }, [showSteps, value, data, target, precision]);
  const sim = useSimulation(steps, JSON.stringify([data, target, precision]));
  const canEdit = useMemo(() => Boolean(value && !formatNumber(value, data.source, 128).approximate), [value, data.source]);
  const conversions = useMemo(() => BASES.map(base => ({ ...base, result: value ? formatNumber(value, base.base, precision) : { text: '', approximate: false } })), [value, precision]);
  const digitCount = value ? whole.toString(2).length : 0;
  return <><div className="workspace-toolbar"><div className="toolbar-actions"><button onClick={() => { const samples = ['87.625', '-42.125', '9007199254740993', '0.1', '255.75']; setData({ source: 10, input: samples[(samples.indexOf(data.input) + 1) % samples.length] }); }}><Shuffle size={15}/><span>Dữ liệu mẫu</span></button><button onClick={() => setData({ source: 10, input: '' })}><RotateCcw size={15}/><span>Reset</span></button></div></div>
    <div className="base-grid">{conversions.map(b => { const { result } = b; const editing = data.source === b.base; const display = editing ? data.input : grouped ? groupNumber(result.text, b.base) : result.text;
      return <section key={b.base} className={`base-card ${b.color} ${editing ? 'source-card' : ''}`}><div className="base-card-head"><div className="base-name"><span className="base-symbol">{b.code}</span><span>{b.name}</span></div><div className="row"><span className="base-number">Base {b.base}</span><CopyButton value={result.text}/></div></div><label className="base-input-label"><span className="sr-only">{b.code} value</span><input aria-label={`${b.code} value`} className="base-input" aria-invalid={editing && Boolean(data.input && calculated.error)} value={display} placeholder={b.base === 10 ? 'Nhập số…' : '0'} spellCheck={false} autoComplete="off" maxLength={4096} onChange={e => setData({ source: b.base, input: e.target.value })}/></label><div className="base-card-footer"><span>{editing ? <><span className="input-dot"/>Đang nhập</> : 'Kết quả'}</span><span className={result.approximate ? 'approximate' : 'exact'}>{value && (result.approximate ? '≈ Gần đúng' : <><Check size={12}/>Chính xác</>)}</span></div></section>;
    })}</div>
    {data.input && <ErrorMessage message={calculated.error}/>}
    <div className="conversion-options"><label className="toggle-label"><input type="checkbox" checked={showSteps} onChange={e => setShowSteps(e.target.checked)}/><span className="switch"/><span>Show steps</span></label><button className={`settings-button ${settings ? 'on' : ''}`} onClick={() => setSettings(!settings)} aria-expanded={settings}><SlidersHorizontal size={15}/>Tùy chọn<ChevronDown size={14}/></button></div>
    <div className={`settings-collapse ${settings ? 'open' : ''}`} inert={!settings}><div><div className="settings-content"><Field label="Precision · chữ số phần lẻ"><select value={precision} onChange={e => setPrecision(Number(e.target.value))}>{[0, 4, 8, 16, 32, 64, 128].map(n => <option value={n} key={n}>{n} chữ số</option>)}</select></Field><label className="check-label"><input type="checkbox" checked={grouped} onChange={e => setGrouped(e.target.checked)}/>Phân nhóm chữ số</label><p>Phần lẻ được cắt theo precision. Ký hiệu ≈ cho biết phần dư chưa bằng 0.</p></div></div></div>
    <Panel title="Binary Representation" note="Nhấn vào một bit để thay đổi giá trị" action={<div className="row"><span className="subtle-label">Unsigned · phần nguyên</span><WidthSelect value={width} onChange={setWidth} max={256}/></div>}>
      {digitCount > 256 ? <p className="info-note">Phần nguyên cần {digitCount} bit, vượt giới hạn 256 bit của editor. Các kết quả chuyển đổi phía trên vẫn chính xác; giảm giá trị để chỉnh từng bit.</p> : <>
      <BitRow value={whole} width={actualWidth} onToggle={canEdit ? index => { if (!value) return; const next = whole ^ (1n << BigInt(index)); const updated = formatNumber(rational((next * value.d + abs % value.d) * (value.n < 0n ? -1n : 1n), value.d), data.source, 128); if (updated.approximate) return; setData({ source: data.source, input: updated.text }); } : undefined}/>
      {!canEdit && value && <p className="info-note">Editor chỉ đọc vì phần lẻ cần hơn 128 chữ số trong cơ số nguồn. Dữ liệu gốc vẫn được giữ chính xác.</p>}
      <div className="bit-equation"><span className="mono">{whole ? Array.from({ length: actualWidth }, (_, i) => actualWidth - 1 - i).filter(i => (whole >> BigInt(i)) & 1n).map(i => String(1n << BigInt(i))).join(' + ') : '0'}</span><strong className="dec mono">= {whole.toString()}</strong></div>
      <div className="bit-legend"><span><i className="legend-square bin"/>Bit đang bật</span><span>MSB · bit quan trọng nhất</span><span>LSB · bit ít quan trọng nhất</span></div></>}
    </Panel>
    {showSteps && <Panel title="Conversion walkthrough" note="Phép chia · trọng số · nhóm bit" action={<select aria-label="Cơ số đích cho lời giải" value={target} onChange={e => setTarget(Number(e.target.value) as Base)}>{BASES.map(b => <option key={b.base} value={b.base}>→ {b.code}</option>)}</select>}><SimulationControls sim={sim} count={steps.length}/><StepsView steps={steps} sim={sim}/></Panel>}

  </>;
}
