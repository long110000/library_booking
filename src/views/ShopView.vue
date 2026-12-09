<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { addToCart } from '../cartStore'
import { books } from '../books'

const search = ref('')
const genre = ref('Everything')
const sortBy = ref('featured')
const genres = ['Everything', ...new Set(books.map((book) => book.genre))]
const toast = ref('')
let toastTimer

const visibleBooks = computed(() => {
  const query = search.value.trim().toLowerCase()
  const matches = books.filter((book) => {
    const matchesGenre = genre.value === 'Everything' || book.genre === genre.value
    const matchesSearch = !query || `${book.title} ${book.author} ${book.genre} ${book.note}`.toLowerCase().includes(query)
    return matchesGenre && matchesSearch
  })

  if (sortBy.value === 'price-low') return [...matches].sort((a, b) => a.price - b.price)
  if (sortBy.value === 'price-high') return [...matches].sort((a, b) => b.price - a.price)
  if (sortBy.value === 'title') return [...matches].sort((a, b) => a.title.localeCompare(b.title))
  return matches
})

function addBook(book) {
  addToCart(book)
  toast.value = `${book.title} added to your bag`
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.value = ''
  }, 2500)
}

function formatPrice(price) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price)
}
</script>

<template>
  <div class="shop-page">
    <section class="shop-hero">
      <div class="hero-copy">
        <p class="eyebrow"><span>✳</span> A SMALL, THOUGHTFUL BOOKSHOP</p>
        <h1>Find a story<br />that <em>feels like yours.</em></h1>
        <p>Good books for curious minds, slow mornings, and the long way home. Picked with care, ready for your next chapter.</p>
        <a class="hero-button" href="#bookshelf">Wander the shelves <span>↓</span></a>
        <div class="hero-note"><span class="note-stars">★★★★★</span> <span>Loved by readers who love a good story</span></div>
      </div>
      <div class="hero-art" aria-label="A little stack of books">
        <div class="hero-sun"></div>
        <div class="hero-plant"><i></i><i></i><i></i><b></b></div>
        <div class="hero-book hero-book-back"><span>take the<br />scenic route</span></div>
        <div class="hero-book hero-book-mid"><span>THE ART OF<br />NOTICING</span></div>
        <div class="hero-book hero-book-front"><span>A GOOD<br />PLACE TO<br />BEGIN</span><i>bookstore edition</i></div>
        <div class="hero-art-caption">a little room<br />for wonder <span>✳</span></div>
      </div>
      <div class="hero-footnote">INDEPENDENTLY PICKED · ALWAYS A GOOD READ</div>
    </section>

    <section class="shelf-section" id="bookshelf">
      <div class="shelf-heading">
        <div>
          <p class="eyebrow">YOUR NEXT FAVORITE</p>
          <h2>Books worth <em>staying in for.</em></h2>
        </div>
        <div class="shelf-count">{{ visibleBooks.length }} good reads</div>
      </div>

      <div class="shop-tools">
        <label class="book-search">
          <span aria-hidden="true">⌕</span>
          <input v-model="search" type="search" placeholder="Search a title, author, or feeling..." aria-label="Search books" />
        </label>
        <label class="sort-select"><span>Sort by</span>
          <select v-model="sortBy" aria-label="Sort books">
            <option value="featured">Our favorites</option>
            <option value="title">Title A–Z</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
        </label>
      </div>

      <div class="genre-tabs" aria-label="Filter by genre">
        <button v-for="item in genres" :key="item" :class="{ selected: genre === item }" @click="genre = item">{{ item }}</button>
      </div>

      <div v-if="visibleBooks.length" class="book-grid">
        <article v-for="(book, index) in visibleBooks" :key="book.id" class="book-card">
          <div class="cover-stage">
            <div class="book-cover" :class="book.cover">
              <span class="cover-ornament">✳</span>
              <span class="cover-title">{{ book.coverLabel }}</span>
              <span class="cover-author">{{ book.author }}</span>
              <span class="cover-publisher">BOOKSTORE EDITIONS</span>
            </div>
            <span v-if="book.featured" class="pick-badge">A good pick</span>
            <span v-else class="book-index">0{{ index + 1 }}</span>
          </div>
          <div class="book-details">
            <div class="book-meta"><span>{{ book.genre }}</span><span class="book-rating">★ {{ book.rating }}</span></div>
            <h3>{{ book.title }}</h3>
            <p class="book-author">by {{ book.author }}</p>
            <p class="book-note">{{ book.note }}</p>
            <div class="book-buy-row"><strong>{{ formatPrice(book.price) }}</strong></div>
            <div class="book-card-actions">
              <RouterLink :to="{ name: 'book', params: { id: book.id } }">View book <span>↗</span></RouterLink>
              <button :aria-label="`Add ${book.title} to bag`" @click="addBook(book)">Add to bag <span>＋</span></button>
            </div>
          </div>
        </article>
      </div>
      <div v-else class="empty-search">
        <span>⌕</span><h3>No pages turned yet.</h3>
        <p>We couldn’t find a book for “{{ search }}”. Try another title, author, or genre.</p>
        <button @click="search = ''; genre = 'Everything'">Clear search</button>
      </div>
    </section>

    <section class="little-note">
      <span class="little-note-star">✳</span>
      <p>We believe the right book finds you at the right time.</p>
      <span>Take your time. The shelves aren’t going anywhere.</span>
      <RouterLink to="/about">A little about us <span>→</span></RouterLink>
    </section>
  </div>

  <Transition name="toast">
    <div v-if="toast" class="shop-toast" role="status">
      <span>✓</span>{{ toast }}<RouterLink to="/basket">View bag →</RouterLink>
    </div>
  </Transition>
</template>
