<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { addBooking } from '../bookingStore'
import { spaces } from '../spaces'

const router = useRouter()
const search = ref('')
const selectedCategory = ref('All spaces')
const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
const selectedDate = ref(today)
const selectedTime = ref('10:00')
const toastMessage = ref('')
const favorites = ref(new Set())
let toastTimer

const categories = ['All spaces', 'Study room', 'Quiet study', 'Workshop space', 'Reading spot']
const filteredSpaces = computed(() => {
  const query = search.value.trim().toLowerCase()
  return spaces.filter((space) => {
    const matchesCategory = selectedCategory.value === 'All spaces' || space.category === selectedCategory.value
    const matchesSearch = !query || `${space.title} ${space.category} ${space.detail} ${space.location}`.toLowerCase().includes(query)
    return matchesCategory && matchesSearch
  })
})

function bookSpace(space) {
  addBooking(space, selectedDate.value, selectedTime.value)
  toastMessage.value = `${space.title} is yours. See you there!`
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = ''
  }, 3200)
}

function toggleFavorite(id) {
  const next = new Set(favorites.value)
  next.has(id) ? next.delete(id) : next.add(id)
  favorites.value = next
}

onUnmounted(() => clearTimeout(toastTimer))
</script>

<template>
  <div class="page-content discover-page">
    <section class="welcome-row">
      <div>
        <p class="eyebrow"><span class="eyebrow-spark">✳</span> A LITTLE SPACE FOR YOU</p>
        <h1>Find your <em>good place.</em></h1>
        <p class="welcome-copy">A window seat, a room to think, a table to make a mess at.<br class="desktop-break" /> Your next favorite spot is right here.</p>
      </div>
      <div class="welcome-note"><span>☼</span><p>Take a breath.<br /><strong>You’re in the right place.</strong></p></div>
    </section>

    <section class="feature-banner" aria-label="Featured space">
      <div class="feature-copy">
        <span class="feature-kicker">THE SPACE OF THE WEEK <span>✦</span></span>
        <h2>Room to<br />let ideas grow.</h2>
        <p>Meet the Sunroom: warm light, plenty of room, and a view that makes the hard things feel a little easier.</p>
        <button class="feature-link" @click="bookSpace(spaces[0])">Book the Sunroom <span aria-hidden="true">→</span></button>
      </div>
      <div class="feature-image">
        <img :src="spaces[0].image" alt="Sunlit shared study space" />
        <div class="image-label"><span>✦</span> Your sunny little corner</div>
        <div class="image-sticker">a good<br />day starts<br />here<span>☼</span></div>
      </div>
      <div class="feature-decoration">g.</div>
    </section>

    <section class="spaces-section">
      <div class="section-heading">
        <div>
          <p class="eyebrow">MAKE YOURSELF AT HOME</p>
          <h2>Spaces to settle into <span>↘</span></h2>
        </div>
        <label class="search-field">
          <span aria-hidden="true">⌕</span>
          <input v-model="search" type="search" placeholder="Find your kind of space..." aria-label="Search spaces" />
          <kbd>⌘ K</kbd>
        </label>
      </div>

      <div class="space-controls">
        <div class="category-tabs" aria-label="Filter spaces">
          <button
            v-for="category in categories"
            :key="category"
            class="category-tab"
            :class="{ selected: selectedCategory === category }"
            @click="selectedCategory = category"
          >{{ category }}</button>
        </div>
        <div class="booking-controls">
          <label><span>Date</span><input v-model="selectedDate" type="date" :min="today" aria-label="Booking date" /></label>
          <label><span>Time</span><select v-model="selectedTime" aria-label="Booking time">
            <option>09:00</option><option>10:00</option><option>11:00</option><option>12:00</option>
            <option>13:00</option><option>14:00</option><option>15:00</option><option>16:00</option>
            <option>17:00</option><option>18:00</option><option>19:00</option>
          </select></label>
        </div>
      </div>

      <div v-if="filteredSpaces.length" class="space-grid">
        <article v-for="(space, index) in filteredSpaces" :key="space.id" class="space-card">
          <div class="space-image" :class="`tone-${space.tone}`">
            <img :src="space.image" :alt="space.title" loading="lazy" />
            <span class="space-badge">{{ space.category }}</span>
            <button
              class="favorite-button"
              :class="{ favorited: favorites.has(space.id) }"
              :aria-label="`${favorites.has(space.id) ? 'Remove' : 'Save'} ${space.title} ${favorites.has(space.id) ? 'from' : 'to'} favorites`"
              :aria-pressed="favorites.has(space.id)"
              @click="toggleFavorite(space.id)"
            >{{ favorites.has(space.id) ? '♥' : '♡' }}</button>
            <span class="space-number">0{{ index + 1 }}</span>
          </div>
          <div class="space-info">
            <div class="space-title-line"><h3>{{ space.title }}</h3><span class="space-symbol">{{ space.icon }}</span></div>
            <p class="space-detail">{{ space.detail }}</p>
            <div class="space-meta"><span>♧ {{ space.capacity }}</span><span>⌖ {{ space.location }}</span></div>
            <button class="book-button" @click="bookSpace(space)">Book this space <span aria-hidden="true">↗</span></button>
          </div>
        </article>
      </div>
      <div v-else class="no-results">
        <span>⌕</span><h3>No spaces found just yet.</h3><p>Try a different search or choose another kind of space.</p>
        <button class="text-button" @click="search = ''; selectedCategory = 'All spaces'">Clear filters</button>
      </div>
    </section>
  </div>

  <Transition name="toast">
    <div v-if="toastMessage" class="toast-message" role="status">
      <span class="toast-check">✓</span><span>{{ toastMessage }}</span>
      <button @click="router.push('/bookings')">View bookings <span>→</span></button>
    </div>
  </Transition>
</template>
