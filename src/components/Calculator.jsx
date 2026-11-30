// 금액 입력용 계산기 키패드. 식 상태는 부모(TxForm)가 갖고, 여기서는 누른 키만 알려 준다.
const KEYS = [
  { key: 'C', label: 'C', kind: 'fn' },
  { key: '⌫', label: '⌫', kind: 'fn', aria: '지우기' },
  { key: '÷', label: '÷', kind: 'op', aria: '나누기' },
  { key: '×', label: '×', kind: 'op', aria: '곱하기' },
  { key: '7' }, { key: '8' }, { key: '9' },
  { key: '−', label: '−', kind: 'op', aria: '빼기' },
  { key: '4' }, { key: '5' }, { key: '6' },
  { key: '+', label: '+', kind: 'op', aria: '더하기' },
  { key: '1' }, { key: '2' }, { key: '3' },
  { key: '=', label: '=', kind: 'eq', aria: '계산' },
  { key: '0' }, { key: '00' }, { key: '000' },
]

export default function Calculator({ onKey, activeOp }) {
  return (
    <div className="calc" role="group" aria-label="계산기">
      {KEYS.map(({ key, label = key, kind = 'num', aria }) => (
        <button
          key={key}
          type="button"
          className={`calc-key ${kind} ${kind === 'op' && activeOp === key ? 'active' : ''}`}
          aria-label={aria}
          // 키를 눌러도 금액 칸의 포커스가 옮겨 가지 않게 (폰 키보드가 튀어나오지 않게)
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onKey(key)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}