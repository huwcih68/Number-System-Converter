import { Panel } from './components';
import { bitwise, type BitwiseOp } from './engine/bitwise';

const rules: Record<BitwiseOp, { formula: string; rule: string; compare: string }> = {
  AND: { formula: 'R = A ∧ B', rule: 'Kết quả là 1 chỉ khi cả A và B đều là 1.', compare: 'NAND đảo kết quả của AND ở từng bit.' },
  OR: { formula: 'R = A ∨ B', rule: 'Kết quả là 1 khi ít nhất một trong hai bit là 1.', compare: 'NOR đảo kết quả của OR ở từng bit.' },
  XOR: { formula: 'R = A ⊕ B', rule: 'Kết quả là 1 khi hai bit khác nhau; giống nhau thì bằng 0.', compare: 'XNOR đảo kết quả của XOR ở từng bit.' },
  NOT: { formula: 'R = ¬A', rule: 'Đảo từng bit: 0 thành 1, 1 thành 0. Không cần toán hạng B.', compare: 'Trong n bit: NOT A = (2ⁿ − 1) − A, với A là mẫu bit unsigned.' },
  NAND: { formula: 'R = ¬(A ∧ B)', rule: 'Kết quả là 0 chỉ khi cả A và B đều là 1; còn lại bằng 1.', compare: 'Cùng đầu vào, NAND và AND luôn có kết quả ngược nhau.' },
  NOR: { formula: 'R = ¬(A ∨ B)', rule: 'Kết quả là 1 chỉ khi cả A và B đều là 0; còn lại bằng 0.', compare: 'Cùng đầu vào, NOR và OR luôn có kết quả ngược nhau.' },
  XNOR: { formula: 'R = ¬(A ⊕ B)', rule: 'Kết quả là 1 khi hai bit giống nhau; khác nhau thì bằng 0.', compare: 'Cùng đầu vào, XNOR và XOR luôn có kết quả ngược nhau.' },
};
const binaryOperations: BitwiseOp[] = ['AND', 'OR', 'XOR', 'NAND', 'NOR', 'XNOR'];

export default function BitwiseReference({ operation, width, sample }: {
  operation: BitwiseOp;
  width: number;
  sample?: { a: bigint; b: bigint; column?: number };
}) {
  const unary = operation === 'NOT';
  const columns = unary ? [operation] : binaryOperations;
  const rows = unary ? [[0, 0], [1, 0]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
  const rule = rules[operation];
  const column = sample?.column;
  const activeA = sample && column !== undefined ? Number((sample.a >> BigInt(column)) & 1n) : null;
  const activeB = sample && column !== undefined ? Number((sample.b >> BigInt(column)) & 1n) : null;
  return <Panel title={`Bảng chân trị · ${operation}`} note="Áp dụng độc lập tại từng vị trí bit. Cột đang xem được tô màu để đối chiếu.">
    <div className="logic-rule"><strong className="mono">{rule.formula}</strong><p>{rule.rule}</p><p className="muted">{rule.compare}</p></div>
    <div className="truth-scroll" role="region" aria-label={`Bảng chân trị ${operation}`} tabIndex={0}>
      <table className="logic-table">
        <caption className="sr-only">{unary ? 'Hai trường hợp của NOT' : 'Bốn cặp bit đầu vào và kết quả của sáu phép logic'}</caption>
        <thead><tr><th scope="col">A</th>{!unary && <th scope="col">B</th>}{columns.map(op => <th scope="col" key={op} className={op === operation ? 'logic-selected' : ''}>{op}{op === operation && <span className="sr-only"> · đang xem</span>}</th>)}</tr></thead>
        <tbody>{rows.map(([a, b]) => <tr key={`${a}${b}`} className={activeA === a && (unary || activeB === b) ? 'logic-current' : ''}>
          <th scope="row" className="mono">{a}</th>{!unary && <td className="mono">{b}</td>}{columns.map(op => <td key={op} className={`mono ${op === operation ? 'logic-selected' : ''}`}>{String(bitwise(BigInt(a), BigInt(b), 2, op) & 1n)}</td>)}
        </tr>)}</tbody>
      </table>
      <div className={`logic-mobile-matrix ${unary ? 'unary' : ''}`} role="table" aria-label={`Bảng chân trị ${operation}`}>
        <div className="logic-mobile-row logic-mobile-header" role="row"><span role="columnheader">A</span>{!unary && <span role="columnheader">B</span>}{columns.map(op => <span role="columnheader" className={op === operation ? 'logic-selected' : ''} key={op}>{op}</span>)}</div>
        {rows.map(([a, b]) => <div className={`logic-mobile-row ${activeA === a && (unary || activeB === b) ? 'logic-current' : ''}`} role="row" key={`${a}${b}`}>
          <span role="cell" className="mono">{a}</span>{!unary && <span role="cell" className="mono">{b}</span>}{columns.map(op => <strong role="cell" className={`mono ${op === operation ? 'logic-selected' : ''}`} key={op}>{String(bitwise(BigInt(a), BigInt(b), 2, op) & 1n)}</strong>)}
        </div>)}
      </div>
    </div>
    <div className="logic-notes"><p>{sample && column !== undefined ? `Đang xét bit ${column}: ${unary ? `NOT ${activeA}` : `${activeA} ${operation} ${activeB}`} = ${bitwise(BigInt(activeA!), BigInt(activeB!), 2, operation) & 1n}. Dòng tương ứng được đánh dấu trong bảng.` : 'Bật Giải thích & mô phỏng rồi nhấn Next step để đánh dấu cặp bit đang xét trong bảng.'}</p><p>Căn A và B theo cùng độ rộng; so từng cột từ trái sang phải. Phép logic không có nhớ (carry) hay mượn (borrow). NOT, NAND, NOR và XNOR chỉ giữ các bit trong độ rộng đã chọn ({width} bit). Signed chỉ đổi cách đọc kết quả theo bù 2.</p></div>
  </Panel>;
}
