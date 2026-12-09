<script setup>
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { addToCart } from '../cartStore'
import { books } from '../books'
import { addReaderReview, readerReviews } from '../reviewStore'

const route = useRoute()
const router = useRouter()
const added = ref(false)
const reviewError = ref('')
const reviewSubmitted = ref(false)
const reviewForm = ref({ name: '', rating: 5, title: '', text: '' })
const book = computed(() => books.find((item) => item.id === route.params.id))
const relatedBooks = computed(() => books
  .filter((item) => item.id !== book.value?.id && item.genre === book.value?.genre)
  .slice(0, 3))
const bookReviews = computed(() => book.value
  ? [
      ...(readerReviews.value[book.value.id] ?? []),
      ...(book.value.reviews ?? []).map((review) => ({ ...review, sample: true })),
    ]
  : [])

watch(() => route.params.id, () => {
  added.value = false
  reviewError.value = ''
  reviewSubmitted.value = false
  reviewForm.value = { name: '', rating: 5, title: '', text: '' }
})

function formatPrice(price) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price)
}

function addBook() {
  addToCart(book.value)
  added.value = true
}

function buyNow() {
  addToCart(book.value)
  router.push({ name: 'basket' })
}

function submitReview() {
  const review = {
    name: reviewForm.value.name.trim(),
    title: reviewForm.value.title.trim(),
    text: reviewForm.value.text.trim(),
    rating: reviewForm.value.rating,
  }

  if (!review.name || !review.title || review.text.length < 10) {
    reviewError.value = 'Add your name, a short title, and at least 10 characters for your review.'
    return
  }

  addReaderReview(book.value.id, review)
  reviewForm.value = { name: '', rating: 5, title: '', text: '' }
  reviewError.value = ''
  reviewSubmitted.value = true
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
        <div class="detail-actions">
          <button class="detail-add-button" @click="addBook">
            {{ added ? 'Added to your bag' : 'Add to your bag' }} <span>{{ added ? '✓' : '＋' }}</span>
          </button>
          <button class="detail-buy-button" @click="buyNow">Buy now <span>→</span></button>
        </div>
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

    <section class="reader-reviews" aria-labelledby="reader-reviews-heading">
      <div class="reviews-heading">
        <div>
          <p class="eyebrow">A FEW WORDS FROM READERS</p>
          <h2 id="reader-reviews-heading">Reader <em>reviews.</em></h2>
        </div>
        <div class="reviews-count"><strong>★ {{ book.rating }}</strong><span>{{ bookReviews.length }} reader notes</span></div>
      </div>
      <p class="sample-review-notice">Sample reviews are included for this demo. Reviews you submit are saved only in this browser.</p>

      <div class="reviews-layout">
        <div class="review-list">
          <article v-for="review in bookReviews" :key="review.id" class="review-card">
            <div class="review-card-top">
              <span class="review-stars" :aria-label="`${review.rating} out of 5 stars`">{{ '★'.repeat(review.rating) }}<span>{{ '★'.repeat(5 - review.rating) }}</span></span>
              <span v-if="review.sample" class="sample-tag">SAMPLE</span>
            </div>
            <h3>{{ review.title }}</h3>
            <p>{{ review.text }}</p>
            <div class="review-byline"><strong>{{ review.name }}</strong><span>{{ review.date }}</span></div>
          </article>
        </div>

        <form class="review-form" @submit.prevent="submitReview">
          <p class="eyebrow">YOUR TURN</p>
          <h3>Leave a little note.</h3>
          <label class="rating-label">Your rating</label>
          <div class="rating-picker" role="radiogroup" aria-label="Your rating">
            <button
              v-for="rating in 5"
              :key="rating"
              type="button"
              role="radio"
              :aria-checked="reviewForm.rating === rating"
              :aria-label="`${rating} star${rating === 1 ? '' : 's'}`"
              :class="{ chosen: rating <= reviewForm.rating }"
              @click="reviewForm.rating = rating"
            >★</button>
          </div>
          <label>Your name<input v-model="reviewForm.name" type="text" maxlength="60" required placeholder="How should we sign it?" /></label>
          <label>Review title<input v-model="reviewForm.title" type="text" maxlength="80" required placeholder="Sum it up in a few words" /></label>
          <label>Your review<textarea v-model="reviewForm.text" rows="4" maxlength="500" required placeholder="What stayed with you after the last page?" /></label>
          <p v-if="reviewError" class="review-error" role="alert">{{ reviewError }}</p>
          <p v-if="reviewSubmitted" class="review-success" role="status">Thanks for sharing your thoughts. Your review has been added.</p>
          <button class="submit-review-button" type="submit">Post your review <span>→</span></button>
        </form>
      </div>
    </section>

    <section v-if="relatedBooks.length" class="related-books">
      <div class="related-heading">
        <div class="related-heading-copy">
          <p class="related-kicker"><span>✳</span> KEEP TURNING PAGES</p>
          <h2>More from the <em>{{ book.genre.toLowerCase() }}</em> shelf</h2>
          <p class="related-subtitle">A few more stories we think you’ll love.</p>
        </div>
        <RouterLink class="related-all-books" to="/">Browse all books <span>↗</span></RouterLink>
      </div>
      <div class="related-grid">
        <RouterLink v-for="related in relatedBooks" :key="related.id" :to="{ name: 'book', params: { id: related.id } }" class="related-card">
          <div class="related-cover-stage">
            <div class="book-cover related-cover" :class="related.cover">
              <span class="cover-ornament">✳</span>
              <span class="cover-title">{{ related.coverLabel }}</span>
              <span class="cover-author">{{ related.author }}</span>
              <span class="cover-publisher">BOOKSTORE EDITIONS</span>
            </div>
          </div>
          <div class="related-card-copy">
            <span class="related-genre">{{ related.genre }} <i>·</i> <span>★ {{ related.rating }}</span></span>
            <h3>{{ related.title }}</h3>
            <p class="related-author">by {{ related.author }}</p>
            <p class="related-note">{{ related.note }}</p>
            <div class="related-card-bottom"><strong>{{ formatPrice(related.price) }}</strong><span>View book ↗</span></div>
          </div>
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
