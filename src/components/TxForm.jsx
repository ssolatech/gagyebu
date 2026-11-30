import { useCallback, useRef, useState } from 'react'
import Sheet from './Sheet.jsx'
import { confirmDialog } from './Dialog.jsx'
import Calculator from './Calculator.jsx'
import { CATEGORIES, METHODS } from '../categories.js'
import { evaluate, formatExpr, hasOperator, press } from '../calc.js'
import { formatNumber, today } from '../utils.js'

const QUICK = [10000, 50000, 100000]

// 계산기를 열어 둔 채로 썼으면 다음에도 열린 상태로 시작한다. (이 기기에만 기억)
const CALC_KEY = 'gagyebu-calc'
function readCalcPref() {
  try {
    return localStorage.getItem(CALC_KEY) === '1'
  } catch {
    return false
  }
}
function writeCalcPref(open) {
  try {
    localStorage.setItem(CALC_KEY, open ? '1' : '0')
  } catch {
    // 기억하지 못해도 계산기는 정상 동작
  }
}

// PC 키보드로도 계산기를 쓸 수 있게
const KEYBOARD = { '+': '+', '-': '−', '*': '×', x: '×', X: '×', '/': '÷', Enter: '=', '=': '=', Backspace: '⌫', Delete: 'C' }

// 내역 추가·수정 시트
export default function TxForm({ initial, defaultDate, saving, onSave, onDelete, onCancel }) {
  const isEdit = Boolean(initial.id)
  const [form, setForm] = useState(() => ({
    type: 'expense',
    amount: 0,
    category: '',
    method: '카드',
    memo: '',
    date: defaultDate || today(),
    ...initial,
  }))
  const [error, setError] = useState('')
  const [dirty, setDirty] = useState(false)
  const [calcOpen, setCalcOpen] = useState(readCalcPref)
  const [expr, setExprState] = useState(() => (initial.amount ? String(initial.amount) : ''))
  // 아주 빠르게 연달아 눌러도 숫자가 빠지지 않게, 최신 식은 ref에서 읽는다.
  const exprRef = useRef(expr)
  function setExpr(next) {
    exprRef.current = next
    setExprState(next)
  }
  const [calcError, setCalcError] = useState('')

  function set(patch) {
    setForm((f) => ({ ...f, ...patch }))
    setDirty(true)
  }

  function changeType(type) {
    if (type === form.type) return
    set({ type, category: '', method: type === 'income' ? '계좌이체' : '카드' })
  }

  function changeAmount(text) {
    const digits = text.replace(/\D/g, '').slice(0, 12)
    set({ amount: Number(digits) })
  }

  // ---- 계산기 ----

  // 식이 바뀔 때마다 바로 계산해서 금액에 넣는다. (= 를 안 눌러도 저장하면 계산 결과가 들어간다)
  function applyExpr(next) {
    setExpr(next)
    const r = evaluate(next)
    setCalcError(r.error ?? '')
    if (r.error === undefined) set({ amount: r.value })
  }

  function calcKey(key) {
    const current = exprRef.current
    if (key === '=') {
      const r = evaluate(current)
      if (r.error) return setCalcError(r.error)
      return applyExpr(r.value ? String(r.value) : '')
    }
    applyExpr(press(current, key))
  }

  function toggleCalc() {
    const open = !calcOpen
    setCalcOpen(open)
    writeCalcPref(open)
    setCalcError('')
    if (open) setExpr(form.amount ? String(form.amount) : '')
  }

  function addQuick(q) {
    if (!calcOpen) return set({ amount: form.amount + q })
    const base = exprRef.current.replace(/[+−×÷]+$/, '')
    applyExpr(base ? `${base}+${q}` : String(q))
  }

  function clearAmount() {
    setExpr('')
    setCalcError('')
    set({ amount: 0 })
  }

  function onAmountKeyDown(e) {
    if (!calcOpen || e.ctrlKey || e.metaKey || e.altKey) return
    const key = /^\d$/.test(e.key) ? e.key : KEYBOARD[e.key]
    if (!key) return
    e.preventDefault()
    calcKey(key)
  }

  const dismiss = useCallback(async () => {
    if (saving) return
    if (
      dirty &&
      !(await confirmDialog({
        title: '작성을 그만둘까요?',
        message: '입력한 내용은 저장되지 않아요.',
        confirmText: '그만두기',
        cancelText: '계속 쓰기',
        tone: 'warn',
        icon: '✏️',
      }))
    )
      return
    onCancel()
  }, [dirty, saving, onCancel])

  async function submit(e) {
    e.preventDefault()
    if (calcOpen && calcError) return setError(`금액 계산을 확인해 주세요. (${calcError})`)
    if (!form.amount) return setError('금액을 입력해 주세요.')
    if (!form.category) return setError('분류를 골라 주세요.')
    setError('')
    try {
      await onSave({ ...form, memo: form.memo.trim() })
    } catch (err) {
      setError(err.message)
    }
  }

  async function remove() {
    const ok = await confirmDialog({
      title: '이 내역을 삭제할까요?',
      message: `${initial.memo || initial.category} · ${formatNumber(initial.amount)}원\n삭제하면 되돌릴 수 없어요.`,
      confirmText: '삭제',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await onDelete(initial.id)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Sheet title={isEdit ? '내역 수정' : '내역 추가'} onDismiss={dismiss}>
      <form className="tx-form" onSubmit={submit}>
        <div className="segment">
          <button type="button" className={form.type === 'expense' ? 'active expense' : ''} onClick={() => changeType('expense')}>
            지출
          </button>
          <button type="button" className={form.type === 'income' ? 'active income' : ''} onClick={() => changeType('income')}>
            수입
          </button>
        </div>

        <div className="amount-block">
          <label className={`amount-field ${calcOpen && formatExpr(expr).length > 13 ? 'long' : ''}`}>
            {calcOpen ? (
              // 계산기를 쓸 때는 폰 키보드 대신 아래 키패드로 입력한다. (PC에서는 키보드도 된다)
              <input
                type="text"
                inputMode="none"
                readOnly
                placeholder="0"
                value={formatExpr(expr)}
                onKeyDown={onAmountKeyDown}
                autoFocus={!isEdit}
                aria-label="금액 계산식"
              />
            ) : (
              <input
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={form.amount ? formatNumber(form.amount) : ''}
                onChange={(e) => changeAmount(e.target.value)}
                autoFocus={!isEdit}
                aria-label="금액"
              />
            )}
            <span>원</span>
          </label>
          {calcOpen && (calcError || hasOperator(expr)) && (
            <p className={`calc-result small ${calcError ? 'error' : ''}`} aria-live="polite">
              {calcError || `= ${formatNumber(form.amount)}원`}
            </p>
          )}
        </div>
        <div className="quick">
          <button
            type="button"
            className={`chip calc-toggle ${calcOpen ? 'active' : ''}`}
            onClick={toggleCalc}
            aria-pressed={calcOpen}
          >
            🧮 계산기
          </button>
          <span className="quick-gap" />
          {QUICK.map((q) => (
            <button key={q} type="button" className="chip" onClick={() => addQuick(q)}>
              +{q / 10000}만
            </button>
          ))}
          {(form.amount > 0 || expr) && (
            <button type="button" className="chip" onClick={clearAmount}>
              지우기
            </button>
          )}
        </div>
        {calcOpen && <Calculator onKey={calcKey} activeOp={/[+−×÷]$/.test(expr) ? expr.at(-1) : null} />}

        <fieldset>
          <legend>분류</legend>
          <div className="cat-grid">
            {CATEGORIES[form.type].map((c) => (
              <button
                key={c.name}
                type="button"
                className={`cat-btn ${form.category === c.name ? 'active' : ''}`}
                style={form.category === c.name ? { borderColor: c.color, background: `${c.color}1f` } : undefined}
                onClick={() => set({ category: c.name })}
              >
                <span>{c.icon}</span>
                {c.name}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="form-row">
          <label>
            <span className="label">날짜</span>
            <input type="date" value={form.date} required onChange={(e) => set({ date: e.target.value })} />
          </label>
          <label>
            <span className="label">결제수단</span>
            <select value={form.method} onChange={(e) => set({ method: e.target.value })}>
              {METHODS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        </div>

        <label>
          <span className="label">메모</span>
          <input
            type="text"
            placeholder={form.type === 'expense' ? '예: 점심 김치찌개' : '예: 11월 급여'}
            value={form.memo}
            maxLength={60}
            onChange={(e) => set({ memo: e.target.value })}
          />
        </label>

        {error && <p className="error small">{error}</p>}

        <div className="form-actions">
          {isEdit && (
            <button type="button" className="danger-btn" onClick={remove} disabled={saving}>
              삭제
            </button>
          )}
          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? '저장 중…' : '저장'}
          </button>
        </div>
      </form>
    </Sheet>
  )
}
