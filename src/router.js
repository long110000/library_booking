import { createRouter, createWebHistory } from 'vue-router'
import ShopView from './views/ShopView.vue'
import BasketView from './views/BasketView.vue'
import BookDetailView from './views/BookDetailView.vue'
import AboutView from './views/AboutView.vue'
import PosView from './views/PosView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'shop', component: ShopView, meta: { title: 'Shop books' } },
    { path: '/basket', name: 'basket', component: BasketView, meta: { title: 'Your bag' } },
    { path: '/books/:id', name: 'book', component: BookDetailView, meta: { title: 'Book details' } },
    { path: '/about', name: 'about', component: AboutView, meta: { title: 'Our story' } },
    { path: '/pos', name: 'pos', component: PosView, meta: { title: 'Point of sale' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

export default router
