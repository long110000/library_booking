<script setup>
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { bookings } from './bookingStore'

const route = useRoute()
const bookingCount = computed(() => bookings.value.length)
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <RouterLink class="brand" to="/" aria-label="Bookstore home">
        <span class="brand-mark">b.</span>
        <span>bookstore<span class="brand-period">.</span></span>
      </RouterLink>

      <div class="sidebar-label">YOUR LIBRARY</div>
      <nav class="main-nav" aria-label="Main navigation">
        <RouterLink to="/" class="nav-link" :class="{ active: route.name === 'discover' }">
          <span class="nav-icon">⌕</span>
          <span>Discover spaces</span>
        </RouterLink>
        <RouterLink to="/bookings" class="nav-link" :class="{ active: route.name === 'bookings' }">
          <span class="nav-icon">▤</span>
          <span>My bookings</span>
          <span v-if="bookingCount" class="nav-count">{{ bookingCount }}</span>
        </RouterLink>
        <RouterLink to="/about" class="nav-link" :class="{ active: route.name === 'about' }">
          <span class="nav-icon">ⓘ</span>
          <span>About the library</span>
        </RouterLink>
      </nav>

      <div class="sidebar-bottom">
        <div class="help-card">
          <span class="help-icon">✳</span>
          <p>Need a quiet corner?</p>
          <span>There’s a space for that.</span>
          <RouterLink to="/">Find your spot <span aria-hidden="true">↗</span></RouterLink>
        </div>
        <div class="profile">
          <div class="avatar">JL</div>
          <div class="profile-copy"><strong>Jamie Lee</strong><span>Library member</span></div>
          <span class="profile-menu" aria-hidden="true">···</span>
        </div>
      </div>
    </aside>

    <main class="main-panel">
      <header class="topbar">
        <div class="breadcrumb"><span>Home</span><span class="breadcrumb-slash">/</span><strong>{{ route.meta.title }}</strong></div>
        <div class="topbar-right">
          <span class="open-status"><span></span> Open until 9:00 PM</span>
          <span class="topbar-divider"></span>
          <button class="notification-button" aria-label="Notifications">♧<i></i></button>
        </div>
      </header>
      <RouterView />
      <footer class="site-footer">
        <span>Made for curious minds.</span>
        <span>Bookstore <span class="footer-dot">·</span> Open daily, 8am–9pm</span>
      </footer>
    </main>
  </div>
</template>
