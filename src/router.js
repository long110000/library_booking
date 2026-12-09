import { createRouter, createWebHistory } from 'vue-router'
import DiscoverView from './views/DiscoverView.vue'
import BookingsView from './views/BookingsView.vue'
import AboutView from './views/AboutView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'discover', component: DiscoverView, meta: { title: 'Discover spaces' } },
    { path: '/bookings', name: 'bookings', component: BookingsView, meta: { title: 'My bookings' } },
    { path: '/about', name: 'about', component: AboutView, meta: { title: 'About the library' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

export default router
