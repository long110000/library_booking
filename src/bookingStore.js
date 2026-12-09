import { ref, watch } from 'vue'

const storageKey = 'gather-library-bookings'

function readBookings() {
  const saved = localStorage.getItem(storageKey)
  return saved ? JSON.parse(saved) : []
}

export const bookings = ref(readBookings())

watch(
  bookings,
  (value) => localStorage.setItem(storageKey, JSON.stringify(value)),
  { deep: true },
)

export function addBooking(space, date, time) {
  const booking = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    spaceId: space.id,
    title: space.title,
    category: space.category,
    location: space.location,
    date,
    time,
    image: space.image,
  }
  bookings.value.unshift(booking)
  return booking
}

export function cancelBooking(id) {
  bookings.value = bookings.value.filter((booking) => booking.id !== id)
}
