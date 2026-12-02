// 분류와 결제수단. 기록에는 이름(name)만 저장하므로, 여기서 이모지·색을 바꿔도 기존 기록은 그대로 보인다.
export const CATEGORIES = {
  expense: [
    { name: '식비', icon: '🍚', color: '#e76f51' },
    { name: '카페·간식', icon: '☕', color: '#b07d62' },
    { name: '교통', icon: '🚌', color: '#2a9d8f' },
    { name: '쇼핑·생활', icon: '🛍️', color: '#e9a23b' },
    { name: '데이트', icon: '🧡', color: '#fb8b24' },
    { name: '주거·통신', icon: '🏠', color: '#457b9d' },
    { name: '의료', icon: '💊', color: '#d1495b' },
    { name: '문화·여가', icon: '🎬', color: '#9b5de5' },
    { name: '경조사', icon: '🎁', color: '#f28482' },
    { name: '기타', icon: '📦', color: '#8d99ae' },
  ],
  income: [
    { name: '월급', icon: '💰', color: '#2a9d8f' },
    { name: '부수입', icon: '💵', color: '#52b788' },
    { name: '용돈', icon: '🧧', color: '#e9a23b' },
    { name: '금융수익', icon: '📈', color: '#457b9d' },
    { name: '기타', icon: '📦', color: '#8d99ae' },
  ],
}

export const METHODS = ['카드', '현금', '계좌이체']

// 이름이 바뀐 분류. 예전 이름으로 저장된 내역은 불러올 때 새 이름으로 옮긴다. (폰 저장 데이터, 시트 불러오기 둘 다)
//  - 2026-12: '쇼핑'과 '생활'을 '쇼핑·생활' 하나로 합침
const RENAMED = {
  expense: { 쇼핑: '쇼핑·생활', 생활: '쇼핑·생활' },
  income: {},
}

export function migrateCategory(type, name) {
  return RENAMED[type]?.[name] ?? name
}

const FALLBACK = { icon: '📦', color: '#8d99ae' }

export function categoryInfo(type, name) {
  return CATEGORIES[type]?.find((c) => c.name === name) ?? { name, ...FALLBACK }
}
