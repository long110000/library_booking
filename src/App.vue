<script setup>
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { cart } from './cartStore'

const route = useRoute()
const cartCount = computed(() => cart.value.reduce((sum, item) => sum + item.quantity, 0))
</script>

<template>
  <div class="store-shell">
    <div class="announcement-bar">A good book goes a long way. <span>Free delivery on orders over $40</span></div>
    <header class="site-header">
      <RouterLink class="brand" to="/" aria-label="Bookstore home">
        <span class="brand-mark">b.</span>
        <span>book<span>store</span></span>
      </RouterLink>
      <nav class="store-nav" aria-label="Main navigation">
        <RouterLink to="/" :class="{ active: route.name === 'shop' }">Shop books</RouterLink>
        <RouterLink to="/about" :class="{ active: route.name === 'about' }">Our story</RouterLink>
        <RouterLink to="/pos" :class="{ active: route.path.startsWith('/pos') }" aria-label="Point of sale">POS</RouterLink>
      </nav>
      <RouterLink class="cart-link" to="/basket" aria-label="Shopping bag">
        <span class="bag-icon" aria-hidden="true">♧</span>
        <span class="cart-label">Your bag</span>
        <span class="cart-count">{{ cartCount }}</span>
      </RouterLink>
    </header>

    <main>
      <RouterView />
    </main>

    <footer class="store-footer">
      <RouterLink class="footer-brand" to="/">bookstore<span>.</span></RouterLink>
      <p>For the stories that stay with you.</p>
      <span>Thoughtfully picked, happily read.</span>
    </footer>
  </div>
</template>
