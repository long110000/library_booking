<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { addToCart } from '../cartStore'
import { books } from '../books'

const route = useRoute()
const added = ref(false)
const book = computed(() => books.find((item) => item.id === route.params.id))
const relatedBooks = computed(() => books
  .filter((item) => item.id !== book.value?.id && item.genre === book.value?.genre)
  .slice(0, 3))

function formatPrice(price) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price)
}

function addBook() {
  addToCart(book.value)
  added.value = true
}
</script>

<template>
  <div v-if="book" class="book-page">
    <nav class="book-breadcrumb" aria-label="Breadcrumb">
      <RouterLink to="/">Shop books</RouterLink><span>/</span><span>{{ book.genre }}</span><span>/</span><strong>{{ book.title }}</strong>
    </nav>

    <section class="book-feature">
      <div class="detail-cover-stage">
        <div class="book-cover detail-cover" :class="book.cover">
          <span class="cover-ornament">✳</span>
          <span class="cover-title">{{ book.coverLabel }}</span>
          <span class="cover-author">{{ book.author }}</span>
          <span class="cover-publisher">BOOKSTORE EDITIONS</span>
        </div>
        <span class="detail-cover-caption">A little story to take home</span>
      </div>

      <div class="book-summary">
        <p class="eyebrow"><span>✳</span> A BOOKSTORE GOOD PICK</p>
        <div class="detail-genre">{{ book.genre }} <span>·</span> <span class="book-rating">★ {{ book.rating }} reader rating</span></div>
        <h1>{{ book.title }}</h1>
        <p class="detail-byline">Words by <strong>{{ book.author }}</strong></p>
        <p class="detail-description">{{ book.description }}</p>
        <div class="detail-price">{{ formatPrice(book.price) }} <span>Paperback · Ships with care</span></div>
        <button class="detail-add-button" @click="addBook">
          {{ added ? 'Added to your bag' : 'Add to your bag' }} <span>{{ added ? '✓' : '＋' }}</span>
        </button>
        <p v-if="added" class="detail-added-note" role="status">A good choice. Your book is waiting in <RouterLink to="/basket">your bag →</RouterLink></p>
        <div class="detail-perks">
          <span><i>✓</i> In stock and ready to ship</span>
          <span><i>✳</i> Free delivery over $40</span>
          <span><i>♡</i> Picked by real readers</span>
        </div>
        <div class="book-facts">
          <div><span>THE DETAILS</span><strong>Paperback edition</strong></div>
          <div><span>ISBN</span><strong>{{ book.isbn }}</strong></div>
          <div><span>GENRE</span><strong>{{ book.genre }}</strong></div>
        </div>
      </div>
    </section>

    <section v-if="relatedBooks.length" class="related-books">
      <div class="related-heading"><div><p class="eyebrow">IF THIS ONE FEELS RIGHT</p><h2>More from the <em>{{ book.genre.toLowerCase() }}</em> shelf.</h2></div><RouterLink to="/">All the books <span>→</span></RouterLink></div>
      <div class="related-grid">
        <RouterLink v-for="related in relatedBooks" :key="related.id" :to="{ name: 'book', params: { id: related.id } }" class="related-card">
          <div class="related-cover-stage"><div class="book-cover related-cover" :class="related.cover"><span class="cover-ornament">✳</span><span class="cover-title">{{ related.coverLabel }}</span><span class="cover-author">{{ related.author }}</span><span class="cover-publisher">BOOKSTORE EDITIONS</span></div></div>
          <div class="related-card-info"><strong>{{ related.title }}</strong><span>{{ formatPrice(related.price) }}</span></div>
          <span class="related-author">{{ related.author }}</span>
        </RouterLink>
      </div>
    </section>
  </div>

  <section v-else class="book-not-found">
    <p class="eyebrow">THIS TITLE HAS TURNED A PAGE</p>
    <h1>We can’t find that book.</h1>
    <p>It may have moved off our shelves. Try browsing the books we have in today.</p>
    <RouterLink class="dark-button" to="/">Back to the bookshop <span>→</span></RouterLink>
  </section>
</template>
