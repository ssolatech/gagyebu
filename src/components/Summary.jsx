import { useEffect, useRef, useState } from 'react'
import { daysBetween, formatWon, inRange, sumBy, today } from '../utils.js'

// 이번 달 요약: 예산이 있으면 "예산에서 남은 돈"을 크게, 없으면 수입−지출을 보여 준다
export default function Summary({ transactions, range, budget, onEditBudget }) {
  const income = sumBy(transactions, 'income')
  const expense = sumBy(transactions, 'expense')
  const hasBudget = budget > 0
  const ratio = hasBudget ? expense / budget : 0
  const left = hasBudget ? budget - expense : income - expense
  const over = left < 0

  // 지금 보고 있는 기간이 오늘을 포함할 때만: 오늘 포함 남은 날, 하루에 쓸 수 있는 돈
  const now = today()
  const daysLeft = hasBudget && inRange(now, range) ? daysBetween(now, range.end) + 1 : 0
  const perDay = daysLeft > 0 && !over ? Math.floor(left / daysLeft) : 0

  // ₩ 동전을 누르면 말풍선이 열리고, 바깥을 누르거나 Esc를 누르면 닫힌다
  const [showTip, setShowTip] = useState(false)
  const tipRef = useRef(null)
  useEffect(() => {
    if (!showTip) return
    const close = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !tipRef.current?.contains(e.target)) setShowTip(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [showTip])

  return (
    <section className="summary">
      {hasBudget ? (
        <div className="budget-main">
          <div className="budget-head">
            <div className="budget-head-text">
              <span className="muted small">{over ? '예산을 넘었어요' : '예산에서 남은 돈'}</span>
              <strong className={`balance ${over ? 'minus' : ratio > 0.8 ? 'warn' : 'ok'}`}>
                {over ? '−' : ''}
                {formatWon(Math.abs(left))}
              </strong>
            </div>
            {daysLeft > 0 && (
              <div className="tip-wrap" ref={tipRef}>
                <button
                  type="button"
                  className="coin-btn"
                  aria-label="하루에 쓸 수 있는 돈 보기"
                  aria-expanded={showTip}
                  onClick={() => setShowTip((v) => !v)}
                >
                  ₩
                </button>
                {showTip && (
                  <div className="tip" role="status">
                    {over ? (
                      <>
                        예산을 넘었어요.
                        <br />
                        다음 기간까지 {daysLeft}일 남았어요.
                      </>
                    ) : (
                      <>
                        남은 {daysLeft}일 동안
                        <br />
                        하루 <strong>{formatWon(perDay)}</strong>씩 쓸 수 있어요
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
          <button type="button" className="budget-edit" onClick={onEditBudget} aria-label="예산 바꾸기">
          <div className="bar big">
            <div
              className={`bar-fill ${over ? 'over' : ratio > 0.8 ? 'warn' : ''}`}
              style={{ width: `${Math.min(ratio, 1) * 100}%` }}
            />
          </div>
          <div className="budget-text small muted">
            <span>예산 {formatWon(budget)}</span>
            <span>
              <strong>{Math.round(ratio * 100)}%</strong> 사용
            </span>
          </div>
          </button>
        </div>
      ) : (
        <div className="summary-main">
          <span className="muted small">수입 − 지출</span>
          <strong className={`balance ${over ? 'minus' : ''}`}>
            {over ? '−' : ''}
            {formatWon(Math.abs(left))}
          </strong>
        </div>
      )}

      <div className="summary-row">
        <div>
          <span className="muted small">수입</span>
          <strong className="income">{formatWon(income)}</strong>
        </div>
        <div>
          <span className="muted small">지출</span>
          <strong className="expense">{formatWon(expense)}</strong>
        </div>
      </div>

      {!hasBudget && (
        <button type="button" className="budget" onClick={onEditBudget}>
          <span className="muted small">＋ 한 달 예산을 정하면 남은 돈을 예산 기준으로 보여 드려요</span>
        </button>
      )}
    </section>
  )
}
