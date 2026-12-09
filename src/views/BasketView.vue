<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { books } from '../books'
import { cart, clearCart, removeFromCart, setQuantity } from '../cartStore'

const freeShippingThreshold = 40
const shippingPrice = 4.95
const orderNumber = ref('')
const basketItems = computed(() => cart.value.map((item) => ({
  ...item,
  book: books.find((book) => book.id === item.id),
})))
const subtotal = computed(() => basketItems.value.reduce((sum, item) => sum + item.book.price * item.quantity, 0))
const shipping = computed(() => subtotal.value === 0 || subtotal.value >= freeShippingThreshold ? 0 : shippingPrice)
const total = computed(() => subtotal.value + shipping.value)
const amountToFreeShipping = computed(() => Math.max(0, freeShippingThreshold - subtotal.value))

function formatPrice(price) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price)
}

function checkout() {
  orderNumber.value = `BK-${Date.now().toString().slice(-6)}`
  clearCart()
}
</script>

<template>
  <div class="basket-page">
    <div v-if="orderNumber" class="order-confirmation" role="status">
      <div class="confirmation-mark">✓</div>
      <p class="eyebrow">CONSIDER THIS A VERY GOOD DAY</p>
      <h1>Your books are <em>on their way.</em></h1>
      <p>This is a demo checkout, so no payment was taken. Your pretend order <strong>{{ orderNumber }}</strong> is all set.</p>
      <RouterLink class="dark-button" to="/">Find another good read <span>→</span></RouterLink>
    </div>

    <template v-else>
      <div class="basket-heading">
        <div>
          <p class="eyebrow">A FEW GOOD READS</p>
          <h1>Your <em>book bag.</em></h1>
          <p>{{ cart.length }} {{ cart.length === 1 ? 'title' : 'titles' }} tucked in for later.</p>
        </div>
        <RouterLink class="continue-link" to="/">← Keep browsing</RouterLink>
      </div>

      <div v-if="basketItems.length" class="basket-layout">
        <section class="basket-list" aria-label="Items in your bag">
          <article v-for="item in basketItems" :key="item.id" class="basket-item">
            <RouterLink
              class="basket-cover-wrap"
              :to="{ name: 'book', params: { id: item.book.id } }"
              :aria-label="`View ${item.book.title} details`"
            >
              <div class="book-cover basket-cover" :class="item.book.cover" role="img" :aria-label="`${item.book.title} book cover`">
                <span class="cover-ornament">✳</span>
                <span class="cover-title">{{ item.book.coverLabel }}</span>
                <span class="cover-author">{{ item.book.author }}</span>
                <span class="cover-publisher">BOOKSTORE EDITIONS</span>
              </div>
            </RouterLink>
            <div class="basket-item-info">
              <span class="book-meta">{{ item.book.genre }}</span>
              <h2><RouterLink :to="{ name: 'book', params: { id: item.book.id } }">{{ item.book.title }}</RouterLink></h2>
              <p>by {{ item.book.author }}</p>
              <button class="remove-button" @click="removeFromCart(item.id)">Remove</button>
            </div>
            <div class="quantity-control" :aria-label="`Quantity for ${item.book.title}`">
              <button :aria-label="`Remove one ${item.book.title}`" :disabled="item.quantity <= 1" @click="setQuantity(item.id, item.quantity - 1)">−</button>
              <span>{{ item.quantity }}</span>
              <button :aria-label="`Add one ${item.book.title}`" @click="setQuantity(item.id, item.quantity + 1)">＋</button>
            </div>
            <strong class="item-price">{{ formatPrice(item.book.price * item.quantity) }}</strong>
          </article>
        </section>

        <aside class="order-summary">
          <p class="eyebrow">THE LITTLE DETAILS</p>
          <h2>Order summary</h2>
          <div class="shipping-progress">
            <span v-if="amountToFreeShipping">Add {{ formatPrice(amountToFreeShipping) }} for free shipping</span>
            <span v-else>You’ve unlocked free shipping ✳</span>
            <div><i :style="{ width: `${Math.min(100, (subtotal / freeShippingThreshold) * 100)}%` }"></i></div>
          </div>
          <div class="summary-row"><span>Subtotal</span><strong>{{ formatPrice(subtotal) }}</strong></div>
          <div class="summary-row"><span>Shipping</span><strong>{{ shipping ? formatPrice(shipping) : 'On us' }}</strong></div>
          <div class="summary-total"><span>Total</span><strong>{{ formatPrice(total) }}</strong></div>
          <button class="checkout-button" @click="checkout">Place demo order <span>→</span></button>
          <p class="demo-note">Demo checkout only — no payment information needed.</p>
          <div class="summary-love"><span>♡</span> Packed with a little extra care.</div>
        </aside>
      </div>

      <div v-else class="empty-bag">
        <div class="empty-bag-icon">✳</div>
        <p class="eyebrow">ROOM FOR A NEW STORY</p>
        <h2>Your bag is taking a little <em>breather.</em></h2>
        <p>There’s nothing in here just yet. Wander through our shelves and see what finds you.</p>
        <RouterLink class="dark-button" to="/">Browse the books <span>→</span></RouterLink>
      </div>
    </template>
  </div>
</template>
