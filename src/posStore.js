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
  if (book.stock < 1) return false

  const existing = registerCart.value.find((item) => item.id === book.id)
  if (existing) {
    if (existing.quantity >= book.stock) return false
    existing.quantity += 1
  } else {
    registerCart.value.push({ id: book.id, quantity: 1 })
  }
  return true
}

export function setRegisterQuantity(bookId, quantity) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    removeFromRegister(bookId)
    return
  }

  const item = registerCart.value.find((entry) => entry.id === bookId)
  const book = books.value.find((entry) => entry.id === bookId)
  if (item && book) item.quantity = Math.min(quantity, book.stock)
}

export function removeFromRegister(bookId) {
  registerCart.value = registerCart.value.filter((item) => item.id !== bookId)
}

export function clearRegisterCart() {
  registerCart.value = []
}

function updateBookCache(savedBook) {
  const index = books.value.findIndex((book) => book.id === savedBook.id)
  let updatedBooks = [...books.value]
  if (index === -1) {
    updatedBooks.push(savedBook)
  } else {
    updatedBooks[index] = savedBook
  }
  books.value = updatedBooks.sort((a, b) => a.title.localeCompare(b.title))

  const cartItem = registerCart.value.find((item) => item.id === savedBook.id)
  if (cartItem && cartItem.quantity > savedBook.stock) {
    if (savedBook.stock === 0) removeFromRegister(savedBook.id)
    else cartItem.quantity = savedBook.stock
  }
}

export async function createPosProduct(product) {
  const savedBook = await requestJson('/api/pos/books', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(product),
  })
  updateBookCache(savedBook)
  return savedBook
}

export async function updatePosProduct(id, product) {
  const savedBook = await requestJson(`/api/pos/books/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(product),
  })
  updateBookCache(savedBook)
  return savedBook
}

export async function loadPosReports(period) {
  return requestJson(`/api/pos/reports?period=${encodeURIComponent(period)}`)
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
  for (const item of sale.items) {
    const book = books.value.find((entry) => entry.id === item.id)
    if (book) book.stock = Math.max(0, book.stock - item.quantity)
  }
  return sale
}
