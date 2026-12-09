import { ref, watch } from 'vue'

const storageKey = 'bookstore-cart'

function readCart() {
  const saved = localStorage.getItem(storageKey)
  if (!saved) return []

  const parsed = JSON.parse(saved)
  if (!Array.isArray(parsed) || parsed.some((item) =>
    !item || typeof item !== 'object' || typeof item.id !== 'string' ||
    !Number.isInteger(item.quantity) || item.quantity < 1
  )) {
    throw new Error('Saved shopping bag data is invalid. Clear the bookstore-cart entry in local storage to continue.')
  }
  return parsed
}

export const cart = ref(readCart())

watch(
  cart,
  (items) => localStorage.setItem(storageKey, JSON.stringify(items)),
  { deep: true },
)

export function addToCart(book) {
  const existing = cart.value.find((item) => item.id === book.id)
  if (existing) {
    existing.quantity += 1
  } else {
    cart.value.push({ id: book.id, quantity: 1 })
  }
}

export function setQuantity(bookId, quantity) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    removeFromCart(bookId)
    return
  }

  const item = cart.value.find((entry) => entry.id === bookId)
  if (item) item.quantity = quantity
}

export function removeFromCart(bookId) {
  cart.value = cart.value.filter((item) => item.id !== bookId)
}

export function clearCart() {
  cart.value = []
}
