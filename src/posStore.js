import { ref, watch } from 'vue'
import { books } from './books'

const cartStorageKey = 'bookstore-register-cart'
const salesStorageKey = 'bookstore-register-sales'
const bookIds = new Set(books.map((book) => book.id))

function readRegisterCart() {
  const saved = localStorage.getItem(cartStorageKey)
  if (!saved) return []

  const parsed = JSON.parse(saved)
  if (!Array.isArray(parsed) || parsed.some((item) =>
    !item || typeof item !== 'object' || typeof item.id !== 'string' ||
    !bookIds.has(item.id) || !Number.isInteger(item.quantity) || item.quantity < 1
  )) {
    throw new Error('Saved register cart data is invalid or references an unavailable book. Clear the bookstore-register-cart entry in local storage to continue.')
  }
  return parsed
}

function readSales() {
  const saved = localStorage.getItem(salesStorageKey)
  if (!saved) return []

  const parsed = JSON.parse(saved)
  if (!Array.isArray(parsed) || parsed.some((sale) =>
    !sale || typeof sale !== 'object' || typeof sale.id !== 'string' ||
    !Array.isArray(sale.items) || sale.items.some((item) =>
      !item || typeof item.id !== 'string' || typeof item.title !== 'string' ||
      typeof item.price !== 'number' || !Number.isInteger(item.quantity) || item.quantity < 1
    ) || !Number.isFinite(sale.total) ||
    typeof sale.createdAt !== 'string' || Number.isNaN(Date.parse(sale.createdAt)) ||
    !['cash', 'card'].includes(sale.paymentMethod)
  )) {
    throw new Error('Saved register sales data is invalid. Clear the bookstore-register-sales entry in local storage to continue.')
  }
  return parsed
}

export const registerCart = ref(readRegisterCart())
export const registerSales = ref(readSales())

watch(
  registerCart,
  (items) => localStorage.setItem(cartStorageKey, JSON.stringify(items)),
  { deep: true },
)

watch(
  registerSales,
  (items) => localStorage.setItem(salesStorageKey, JSON.stringify(items)),
  { deep: true },
)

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

export function recordSale({ items, subtotal, tax, total, paymentMethod, cashReceived, change }) {
  const sale = {
    id: `POS-${Date.now().toString(36).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    items: items.map(({ book, quantity }) => ({
      id: book.id,
      title: book.title,
      price: book.price,
      quantity,
    })),
    subtotal,
    tax,
    total,
    paymentMethod,
    cashReceived,
    change,
  }

  registerSales.value = [sale, ...registerSales.value].slice(0, 20)
  return sale
}
