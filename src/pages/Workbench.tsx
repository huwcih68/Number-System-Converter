import { useEffect, useMemo, useRef } from 'react';
import { ArrowDown } from 'lucide-react';
import BitwiseReference from '../BitwiseReference';
import { BitRow, Panel, Field, WidthSelect, BaseSelect, useStored, ErrorMessage, ResultPanel, Stat, FlagIndicator, SimulationControls, useSimulation, StepsView } from '../components';
import { integer, bits, mask } from '../engine/validation';
import { arithmetic } from '../engine/arithmetic';
import type { ArithmeticOp } from '../engine/arithmetic';
import { bitwise } from '../engine/bitwise';
import type { BitwiseOp } from '../engine/bitwise';
import { shift } from '../engine/shift';
import type { ShiftOp } from '../engine/shift';
import { decode, encode } from '../engine/signed';
import type { Base, Representation, Step } from '../engine/types';
import { representations } from './Signed';

function MovingBits({ before, width, operation, stepKey }: { before: bigint; width: number; operation: string; stepKey: number }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!root.current || reduced || stepKey < 0) return;
    const cells = Array.from(root.current.querySelectorAll<HTMLElement>('.moving-bit')); const animations: Animation[] = [];
    const left = ['LSL', 'ASL', 'ROL'].includes(operation), rotate = operation.startsWith('RO');
    cells.forEach((cell, i) => { const edge = left ? i === 0 : i === width - 1; const dx = left ? -44 : 44; const end = left ? (width - 1) * 44 : -(width - 1) * 44;
      const frames = edge && rotate ? [{ transform: 'translate(0,0)' }, { transform: `translate(0,-40px)`, offset: 0.25 }, { transform: `translate(${end}px,-40px)`, offset: 0.75 }, { transform: `translate(${end}px,0)` }] : [{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${dx}px)`, opacity: edge ? 0 : 1 }];
      animations.push(cell.animate(frames, { duration: 500, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' }));
    });
    const incoming = root.current.querySelector<HTMLElement>('.moving-incoming');
    if (incoming) animations.push(incoming.animate([{ transform: `translateX(${left ? 44 : -44}px)`, opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' }));
    return () => animations.forEach(a => a.cancel());
  }, [stepKey, operation, width, before]);
  const left = ['LSL', 'ASL', 'ROL'].includes(operation); const inserted = operation === 'ASR' ? String(before >> BigInt(width - 1)) : '0';
  return <div className="motion-scroll"><div className="moving-bits" ref={root} style={{ width: width * 44 }}>{bits(before, width).split('').map((b, i) => <span className={`moving-bit ${b === '1' ? 'one' : ''}`} key={i} style={{ left: i * 44 }}>{b}</span>)}{!operation.startsWith('RO') && <span className={`moving-incoming ${inserted === '1' ? 'one' : ''}`} style={{ left: left ? (width - 1) * 44 : 0 }}>{inserted}</span>}</div></div>;
}
export default function Workbench({ operation, kind }: { operation: string; kind: 'arithmetic' | 'bitwise' | 'shift' }) {
  const [data, setData] = useStored('workbench-' + operation, { a: kind === 'arithmetic' ? '250' : '10110110', b: kind === 'arithmetic' ? '243' : '11001100', base: (kind === 'arithmetic' ? 10 : 2) as Base, width: 8, signed: false, representation: 'twos' as Representation, full: false, count: 1, method: 'borrow', explain: true });
  const set = (v: Partial<typeof data>) => setData({ ...data, ...v }); const unary = kind === 'shift' || operation === 'NOT';
  const result = useMemo(() => { try {
    const m = mask(data.width); if (data.width > 128) throw new Error('Workspace này hỗ trợ tối đa 128 bit (tích đầy đủ 256 bit).');
    const inputA = integer(data.a, data.base), inputB = unary ? 0n : integer(data.b, data.base); const rep = data.signed ? data.representation : 'unsigned';
    function operand(n: bigint) { if (data.base !== 10) { if (n < 0n || n > m) throw new Error('Mẫu bit BIN/OCT/HEX phải vừa độ rộng.'); return decode(n, data.width, rep).value; } return n; }
    const a = kind === 'arithmetic' ? operand(inputA) : inputA, b = kind === 'arithmetic' ? operand(inputB) : inputB;
    if (kind !== 'arithmetic' && (a > m || b > m || a < -(1n << BigInt(data.width - 1)) || b < -(1n << BigInt(data.width - 1)))) throw new Error('Toán hạng vượt độ rộng bit đã chọn.');
    if (kind === 'arithmetic') { const r = arithmetic(a, b, data.width, rep, operation as ArithmeticOp, data.explain, data.method); return { type: 'arithmetic' as const, r, a: r.rawA, b: r.rawB, raw: r.stored.raw, value: r.stored.value, steps: r.steps, error: '' }; }
    if (kind === 'bitwise') { const raw = bitwise(a, b, data.width, operation as BitwiseOp); const steps: Step[] = data.explain ? Array.from({ length: data.width }, (_, i) => { const index = data.width - 1 - i, x = Number((a >> BigInt(index)) & 1n), y = Number((b >> BigInt(index)) & 1n), v = Number((raw >> BigInt(index)) & 1n); return { title: operation === 'NOT' ? `NOT ${x} = ${v}` : `${x} ${operation} ${y} = ${v}`, detail: `Bit ${index} · mask ${data.width}-bit`, column: index, kind: 'logic' }; }) : []; return { type: 'bitwise' as const, a: a & m, b: b & m, raw, value: decode(raw, data.width, data.signed ? 'twos' : 'unsigned').value, steps, error: '' }; }
    const r = shift(a, data.width, data.count, operation as ShiftOp, data.signed, data.explain); return { type: 'shift' as const, r, a: a & m, b: 0n, raw: r.raw, value: r.after, steps: data.explain ? r.steps : [], error: '' };
  } catch (e) { return { type: 'error' as const, steps: [] as Step[], error: (e as Error).message }; } }, [data, operation, kind, unary]);
  const sim = useSimulation(result.steps, JSON.stringify(data)); const current = result.steps[sim.index]; const r = result.type === 'arithmetic' ? result.r : null;
  const displayRaw = result.type !== 'error' && kind === 'arithmetic' && data.full && r ? encode(r.exact, data.width * 2, data.signed ? data.representation : 'unsigned').raw : result.type !== 'error' ? result.raw : 0n;
  const multiply = operation === 'multiply', calcWidth = multiply ? data.width * 2 : data.width;
  const magnitude = (raw: bigint) => { const v = decode(raw, data.width, data.signed ? data.representation : 'unsigned').value; return v < 0n ? -v : v; };
  return <><Panel title={kind === 'arithmetic' ? 'Operands & configuration' : kind === 'bitwise' ? 'Bitwise logic' : 'Shift & rotation'} note={kind === 'arithmetic' ? 'DEC nhập giá trị số. BIN / OCT / HEX nhập mẫu bit theo biểu diễn đã chọn.' : 'Các phép đảo bit luôn được giới hạn bằng bit mask.'}><div className="form-grid"><Field label="Cơ số đầu vào"><BaseSelect value={data.base} onChange={base => set({ base, a: '0', b: '0' })}/></Field><Field label="Độ rộng"><WidthSelect value={data.width} onChange={width => set({ width })}/></Field><Field label="Chế độ"><select value={String(data.signed)} onChange={e => set({ signed: e.target.value === 'true' })}><option value="false">Unsigned</option><option value="true">Signed</option></select></Field>{kind === 'arithmetic' ? <Field label="Biểu diễn có dấu"><select disabled={!data.signed} value={data.representation} onChange={e => set({ representation: e.target.value as Representation })}>{representations.filter(r => r.value !== 'unsigned').map(r => <option key={r.value} value={r.value}>{r.label}</option>)}</select></Field> : kind === 'shift' ? <Field label="Shift count"><input aria-label="Shift count" type="number" min="0" max="1024" value={data.count} onChange={e => set({ count: Number(e.target.value) })}/></Field> : <div className="field"><span>Operation</span><div className="operation-name mono">{operation}</div></div>}
      <Field label="Operand A" className={unary ? 'span-4' : 'span-2'}><input aria-label="Operand A" className="large-input" value={data.a} maxLength={4096} onChange={e => set({ a: e.target.value })} spellCheck={false}/></Field>{!unary && <Field label="Operand B" className="span-2"><input aria-label="Operand B" className="large-input" value={data.b} maxLength={4096} onChange={e => set({ b: e.target.value })} spellCheck={false}/></Field>}</div>
      <div className="form-options">{kind === 'arithmetic' && <label className="check-label"><input type="checkbox" checked={data.full} onChange={e => set({ full: e.target.checked })}/>Full precision result</label>}{operation === 'subtract' && <Field label="Phương pháp giải"><select value={data.method} onChange={e => set({ method: e.target.value })}><option value="borrow">Borrow method</option><option value="twos">Two’s complement method</option></select></Field>}<label className="check-label"><input type="checkbox" checked={data.explain} onChange={e => set({ explain: e.target.checked })}/>Giải thích & mô phỏng</label></div><ErrorMessage message={result.error}/></Panel>
    {kind === 'bitwise' && <BitwiseReference operation={operation as BitwiseOp} width={data.width} sample={result.type === 'bitwise' ? { a: result.a, b: result.b, column: current?.column } : undefined}/>}
    {result.type !== 'error' && <><Panel title={kind === 'arithmetic' ? 'Binary calculation' : kind === 'shift' ? 'Bit movement' : 'Bit-by-bit operation'} note={current?.title || 'Nhấn Play hoặc Next step để theo dõi từng bước.'} action={<span className="badge mono">{data.width}-bit · {operation.toUpperCase()}</span>}>
      {kind === 'shift' ? <><div className="row-label">Original · nhấn bit để chỉnh</div><BitRow value={result.a} width={data.width} onToggle={i => set({ base: 2, a: (result.a ^ (1n << BigInt(i))).toString(2) })} signed={data.signed} representation="twos"/><MovingBits before={sim.index > 0 && result.steps[sim.index - 1]?.bits ? BigInt('0b' + result.steps[sim.index - 1].bits) : result.a} width={data.width} operation={operation} stepKey={sim.index}/><div className="row-label">{operation.startsWith('RO') ? '↶ Các bit quay về đầu còn lại' : '↓ Bit trượt đến vị trí mới'}</div><BitRow value={current?.bits ? BigInt('0b' + current.bits) : result.raw} width={data.width}/></> : <div className="calculation-scroll"><div className="vertical-calculation" style={{ minWidth: calcWidth * 38 + 64 }}>
        <div className="calculation-row carry-row"><span>{operation === 'subtract' ? 'borrow' : 'carry'}</span><div className="calculation-digits">{bits(0n, data.width).split('').map((_, i) => <i className={current?.column === data.width - 2 - i && current.carry ? 'flying-carry' : ''} key={i}>{current?.column === data.width - 2 - i ? current.carry || '·' : '·'}</i>)}</div></div>
        <div className="calculation-row"><span>{multiply && data.signed ? '|A|' : 'A'}</span><div className="calculation-digits">{bits(multiply ? magnitude(result.a) : result.a, calcWidth).split('').map((b, i) => <i className={current?.column === calcWidth - 1 - i ? 'column-active' : ''} key={i}>{b}</i>)}</div></div>
        {!unary && <div className="calculation-row"><span>{kind === 'bitwise' ? operation : operation === 'add' ? '+' : operation === 'subtract' ? '−' : '×'}</span><div className="calculation-digits">{bits(multiply ? magnitude(result.b) : result.b, calcWidth).split('').map((b, i) => <i className={current?.column === calcWidth - 1 - i ? 'column-active' : ''} key={i}>{b}</i>)}</div></div>}
        {multiply && result.steps.map((s, index) => s.kind === 'partial' && (sim.mode === 'instant' || index <= sim.index) ? <div className={`calculation-row partial-product ${index === sim.index ? 'current-product' : ''}`} key={index}><span>{s.column === 0 ? '+' : `<<${s.column}`}</span><div className="calculation-digits">{s.bits!.split('').map((b, i) => <i key={i}>{b}</i>)}</div></div> : null)}
        <div className="calculation-line"/><div className="calculation-row result-line"><span>=</span><div className="calculation-digits">{bits(multiply && r ? (r.exact < 0n ? -r.exact : r.exact) : kind === 'arithmetic' && current?.bits ? BigInt('0b' + current.bits) : result.raw, calcWidth).split('').map((b, i) => <i className={current?.column === calcWidth - 1 - i ? 'column-active' : ''} key={i}>{sim.mode !== 'instant' && sim.index < 0 ? '·' : b}</i>)}</div></div>
        {r && <div className="calculation-supplement"><span>{multiply && data.signed ? 'Khôi phục dấu & mã hóa: ' : 'Full result: '}</span><strong>{r.exact < 0n ? '−' : ''}{(r.exact < 0n ? -r.exact : r.exact).toString(2)}</strong></div>}
      </div></div>}
      {current && <div className={`animated-equation ${current.kind}`} key={sim.index}><ArrowDown size={16}/><span className="mono">{current.detail}</span></div>}
      {r && <dl className="stats-grid"><Stat label="Kết quả toán học" value={r.exact.toString()}/><Stat label={`Lưu trong ${data.width} bit`} value={r.stored.value.toString()}/><Stat label="Carry out (raw bits)" value={r.carry ? '1' : '0'}/><Stat label="Unsigned overflow" value={r.unsignedOverflow ? 'Có' : 'Không'}/></dl>}
      {result.type === 'shift' && <dl className="stats-grid"><Stat label="Decimal before" value={result.r.before.toString()}/><Stat label="Decimal after" value={result.r.after.toString()}/><Stat label="Bits shifted out (thứ tự)" value={result.r.out || '—'}/><Stat label="Bits inserted (thứ tự)" value={result.r.inserted || '—'}/></dl>}
      {data.explain && <SimulationControls sim={sim} count={result.steps.length}/>}</Panel>
      <ResultPanel value={r && data.full ? r.exact : result.value} raw={r && data.full && r.exact < 0n && !data.signed ? undefined : displayRaw} width={data.full && r ? data.width * 2 : data.width}/>
      {r && <div className="flag-grid"><FlagIndicator name="C" active={r.carry} description="Carry: bit ra ngoài khi cộng/nhân các mẫu bit unsigned. Phép trừ dùng B."/><FlagIndicator name="B" active={r.borrow} description="Borrow: A raw < B raw khi trừ; độc lập với signed overflow."/><FlagIndicator name="V" active={r.overflow} description="Signed overflow: kết quả toán học nằm ngoài miền biểu diễn có dấu."/><FlagIndicator name="Z" active={r.zero} description="Zero: giá trị lưu sau phép toán bằng 0."/><FlagIndicator name="N" active={r.negative} description="Negative: giá trị lưu được diễn giải là âm."/></div>}
      {result.type === 'shift' && <FlagIndicator name="Overflow" active={result.r.overflow} description="Dịch trái làm giá trị toán học vượt miền đang chọn. Rotate và dịch phải không xét overflow."/>}
      {kind === 'shift' && <p className="info-note">ASR lặp lại MSB, kể cả khi xem giá trị unsigned. ASL và LSL có cùng mẫu bit; ở Signed, kiểm tra overflow dựa trên giá trị bù 2. Rotate áp dụng count modulo độ rộng. Hiển thị tối đa 128 bước, kết quả vẫn xử lý đủ count.</p>}
      {r && data.signed && data.representation !== 'twos' && <p className="info-note">Sign-magnitude/bù 1 được tính qua giá trị số rồi mã hóa lại. Khi overflow, giữ các bit độ lớn thấp và dấu của kết quả. Carry/Borrow hiển thị phép toán trên mẫu bit raw để so sánh, không quyết định kết quả có dấu.</p>}
      {data.explain && <Panel title={operation === 'multiply' ? 'Partial products · tích riêng' : 'Step trace'} note="Chọn một bước để xem trạng thái tương ứng"><StepsView steps={result.steps} sim={sim}/></Panel>}
    </>}
  </>;
}
