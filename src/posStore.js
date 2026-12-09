import { ref } from 'vue'

export const books = ref([])
export const registerCart = ref([])
export const registerSales = ref([])

async function requestJson(path, options) {
  const response = await fetch(path, options)
  const payload = await response.json()

  if (!response.ok) {
    throw new Error(payload.error || `POS request failed with status ${response.status}.`)
  }
  return payload
}

export async function loadPosData() {
  const [catalog, sales] = await Promise.all([
    requestJson('/api/pos/books'),
    requestJson('/api/pos/sales'),
  ])

  if (!Array.isArray(catalog) || !Array.isArray(sales)) {
    throw new Error('POS API returned invalid catalog or sales data.')
  }

  books.value = catalog
  registerSales.value = sales
}

export function addToRegister(book) {
  const existing = registerCart.value.find((item) => item.id === book.id)
  if (existing) {
    existing.quantity += 1
  } else {
    registerCart.value.push({ id: book.id, quantity: 1 })
  }
}

export function setRegisterQuantity(bookId, quantity) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    removeFromRegister(bookId)
    return
  }

  const item = registerCart.value.find((entry) => entry.id === bookId)
  if (item) item.quantity = quantity
}

export function removeFromRegister(bookId) {
  registerCart.value = registerCart.value.filter((item) => item.id !== bookId)
}

export function clearRegisterCart() {
  registerCart.value = []
}

export async function recordSale({ items, paymentMethod, cashReceived }) {
  const sale = await requestJson('/api/pos/sales', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      items: items.map(({ book, quantity }) => ({ id: book.id, quantity })),
      paymentMethod,
      cashReceived,
    }),
  })

  registerSales.value = [sale, ...registerSales.value].slice(0, 20)
  return sale
}
