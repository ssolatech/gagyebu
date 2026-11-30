// 금액 계산기용 식 계산. eval 없이 직접 계산한다. (CSP에서도 eval은 막혀 있다)
// 식은 숫자와 연산자(+ − × ÷)만 들어 있는 문자열이다. 예: '12000+3500×2'
// × ÷ 를 + − 보다 먼저 계산하고, 결과는 원 단위로 반올림한다.
import { formatNumber } from './utils.js'

export const OPS = ['+', '−', '×', '÷']
const MAX_AMOUNT = 999_999_999_999
const MAX_DIGITS = 12

const isOp = (ch) => OPS.includes(ch)
const split = (expr) => expr.split(/([+−×÷])/).filter((p) => p !== '')

// 끝에 붙은 연산자는 무시하고 계산한다. ('12000+' → 12000)
// { value } 또는 { error } 를 돌려준다. 빈 식이면 { value: 0 }.
export function evaluate(expr) {
  const parts = split(expr.replace(/[+−×÷]+$/, ''))
  if (parts.length === 0) return { value: 0 }

  const terms = [Number(parts[0])]
  const signs = []
  for (let i = 1; i < parts.length; i += 2) {
    const op = parts[i]
    const n = Number(parts[i + 1])
    if (op === '×') terms[terms.length - 1] *= n
    else if (op === '÷') {
      if (n === 0) return { error: '0으로 나눌 수 없어요' }
      terms[terms.length - 1] /= n
    } else {
      signs.push(op)
      terms.push(n)
    }
  }
  let result = terms[0]
  signs.forEach((op, i) => {
    result = op === '+' ? result + terms[i + 1] : result - terms[i + 1]
  })

  const value = Math.round(result)
  if (!Number.isFinite(value)) return { error: '계산할 수 없어요' }
  if (value < 0) return { error: '결과가 0원보다 작아요' }
  if (value > MAX_AMOUNT) return { error: '금액이 너무 커요' }
  return { value }
}

export const hasOperator = (expr) => /[+−×÷]/.test(expr.replace(/[+−×÷]+$/, ''))

// 화면 표시용: '12000+3500' → '12,000 + 3,500'
export function formatExpr(expr) {
  return split(expr)
    .map((p) => (isOp(p) ? ` ${p} ` : formatNumber(Number(p))))
    .join('')
}

// 키 하나를 눌렀을 때 새 식을 돌려준다.
export function press(expr, key) {
  if (key === 'C') return ''
  if (key === '⌫') return expr.slice(0, -1)

  if (isOp(key)) {
    if (!expr) return '' // 맨 앞에는 연산자를 둘 수 없다
    return isOp(expr.at(-1)) ? expr.slice(0, -1) + key : expr + key // 연산자를 연달아 누르면 바꾼다
  }

  // 숫자 ('0'~'9', '00', '000')
  const last = split(expr).at(-1) ?? ''
  const current = isOp(last) ? '' : last
  const base = current ? expr.slice(0, -current.length) : expr
  let next = current + key
  next = next.replace(/^0+(?=\d)/, '') // 앞자리 0 정리: '0' 다음 '5' → '5', '00' 단독 → '0'
  if (next.length > MAX_DIGITS) return expr
  return base + next
}
