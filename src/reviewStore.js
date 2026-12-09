import { ref, watch } from 'vue'

const storageKey = 'bookstore-reader-reviews'

function readReviews() {
  const saved = localStorage.getItem(storageKey)
  if (!saved) return {}

  const parsed = JSON.parse(saved)
  const invalidReviews = !parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
    Object.values(parsed).some((entries) => !Array.isArray(entries) || entries.some((review) =>
      !review || typeof review.id !== 'string' || typeof review.name !== 'string' ||
      typeof review.title !== 'string' || typeof review.text !== 'string' ||
      !Number.isInteger(review.rating) || review.rating < 1 || review.rating > 5
    ))

  if (invalidReviews) {
    throw new Error('Saved book reviews are invalid. Clear the bookstore-reader-reviews entry in local storage to continue.')
  }
  return parsed
}

export const readerReviews = ref(readReviews())

watch(
  readerReviews,
  (value) => localStorage.setItem(storageKey, JSON.stringify(value)),
  { deep: true },
)

export function addReaderReview(bookId, review) {
  const savedReview = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: review.name,
    title: review.title,
    text: review.text,
    rating: review.rating,
    date: new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' }).format(new Date()),
  }
  readerReviews.value = {
    ...readerReviews.value,
    [bookId]: [savedReview, ...(readerReviews.value[bookId] ?? [])],
  }
}
