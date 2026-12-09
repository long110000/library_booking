<script setup>
import { computed, onMounted, ref } from 'vue'
import PosNavigation from '../components/PosNavigation.vue'
import { books, createPosProduct, loadPosData, updatePosProduct } from '../posStore'

const lowStockLimit = 5
const search = ref('')
const stockFilter = ref('all')
const isLoading = ref(true)
const isSaving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const form = ref(emptyProduct())

function emptyProduct() {
  return {
    id: '',
    title: '',
    author: '',
    genre: '',
    barcode: '',
    price: 0,
    stock: 0,
    cover: 'cover-green',
    coverLabel: '',
  }
}

const lowStockCount = computed(() => books.value.filter((book) => book.stock > 0 && book.stock <= lowStockLimit).length)
const outOfStockCount = computed(() => books.value.filter((book) => book.stock === 0).length)
const coverOptions = computed(() => [...new Set(books.value.map((book) => book.cover))])
const filteredBooks = computed(() => {
  const query = search.value.trim().toLowerCase()
  return books.value.filter((book) => {
    const matchesText = !query || `${book.title} ${book.author} ${book.genre} ${book.barcode}`.toLowerCase().includes(query)
    const matchesStock = stockFilter.value === 'all' ||
      (stockFilter.value === 'low' && book.stock > 0 && book.stock <= lowStockLimit) ||
      (stockFilter.value === 'out' && book.stock === 0)
    return matchesText && matchesStock
  })
})

async function loadInventory() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    await loadPosData()
  } catch (error) {
    errorMessage.value = `Unable to load POS inventory: ${error.message}`
  } finally {
    isLoading.value = false
  }
}

onMounted(loadInventory)

function formatPrice(price) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price)
}

function editProduct(book) {
  form.value = { ...book }
  errorMessage.value = ''
  successMessage.value = ''
}

function resetForm() {
  form.value = emptyProduct()
  errorMessage.value = ''
  successMessage.value = ''
}

async function saveProduct() {
  isSaving.value = true
  errorMessage.value = ''
  successMessage.value = ''
  const editing = Boolean(form.value.id)
  const payload = { ...form.value }

  try {
    const saved = editing
      ? await updatePosProduct(form.value.id, payload)
      : await createPosProduct(payload)
    successMessage.value = `${saved.title} ${editing ? 'updated' : 'added'} to POS inventory.`
    if (!editing) form.value = emptyProduct()
  } catch (error) {
    errorMessage.value = `Unable to save product: ${error.message}`
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <div class="pos-page pos-management-page">
    <header class="pos-page-header">
      <div>
        <p class="eyebrow"><span>✳</span> STAFF REGISTER</p>
        <h1>Stock the <em>shelves.</em></h1>
        <p>Manage the POS catalog and keep an eye on what is running low.</p>
      </div>
      <div class="register-status"><i></i><span>Inventory database</span><strong>SQLITE</strong></div>
    </header>

    <PosNavigation />

    <div v-if="errorMessage" class="pos-error" role="alert">
      <p>{{ errorMessage }}</p><button @click="loadInventory">Retry</button>
    </div>
    <p v-if="successMessage" class="inventory-success" role="status">{{ successMessage }}</p>

    <div class="inventory-summary">
      <article><span>POS products</span><strong>{{ books.length }}</strong></article>
      <article><span>Low stock · 1–{{ lowStockLimit }}</span><strong>{{ lowStockCount }}</strong></article>
      <article><span>Out of stock</span><strong>{{ outOfStockCount }}</strong></article>
    </div>

    <div class="pos-inventory-layout">
      <section class="inventory-list" aria-label="POS inventory">
        <div class="inventory-list-heading">
          <div><p class="eyebrow">PRODUCT CATALOG</p><h2>Inventory</h2></div>
          <span>{{ filteredBooks.length }} shown</span>
        </div>
        <label class="pos-search">
          <span aria-hidden="true">⌕</span>
          <input v-model="search" type="search" placeholder="Search title, barcode, author..." aria-label="Search POS inventory" />
        </label>
        <div class="inventory-filters" aria-label="Filter inventory">
          <button :class="{ selected: stockFilter === 'all' }" @click="stockFilter = 'all'">All</button>
          <button :class="{ selected: stockFilter === 'low' }" @click="stockFilter = 'low'">Low stock</button>
          <button :class="{ selected: stockFilter === 'out' }" @click="stockFilter = 'out'">Out of stock</button>
        </div>

        <div v-if="isLoading" class="pos-no-results">Loading inventory…</div>
        <div v-else-if="filteredBooks.length" class="inventory-product-list">
          <article v-for="book in filteredBooks" :key="book.id" class="inventory-product">
            <div class="inventory-product-cover">
              <div class="book-cover pos-mini-cover" :class="book.cover" role="img" :aria-label="`${book.title} book cover`">
                <span class="cover-ornament">✳</span><span class="cover-title">{{ book.coverLabel }}</span>
                <span class="cover-author">{{ book.author }}</span><span class="cover-publisher">BOOKSTORE EDITIONS</span>
              </div>
            </div>
            <div class="inventory-product-copy">
              <span>{{ book.genre }}</span>
              <h3>{{ book.title }}</h3>
              <p>{{ book.author }} · {{ book.barcode }}</p>
            </div>
            <div class="inventory-product-stock">
              <strong>{{ book.stock }}</strong>
              <span :class="book.stock === 0 ? 'stock-empty' : book.stock <= lowStockLimit ? 'stock-low' : 'stock-ok'">
                {{ book.stock === 0 ? 'Out of stock' : book.stock <= lowStockLimit ? 'Low stock' : 'In stock' }}
              </span>
            </div>
            <strong class="inventory-product-price">{{ formatPrice(book.price) }}</strong>
            <button class="inventory-edit-button" :aria-label="`Edit ${book.title}`" @click="editProduct(book)">Edit</button>
          </article>
        </div>
        <div v-else class="pos-no-results">No products match this filter.</div>
      </section>

      <aside class="inventory-form-panel">
        <div class="inventory-form-heading">
          <div><p class="eyebrow">{{ form.id ? 'EDIT PRODUCT' : 'NEW PRODUCT' }}</p><h2>{{ form.id ? 'Update a book' : 'Add a book' }}</h2></div>
          <button v-if="form.id" class="form-cancel-button" @click="resetForm">Cancel</button>
        </div>
        <form class="inventory-form" @submit.prevent="saveProduct">
          <label>Book title<input v-model.trim="form.title" required maxlength="160" /></label>
          <label>Author<input v-model.trim="form.author" required maxlength="120" /></label>
          <label>Genre<input v-model.trim="form.genre" required maxlength="60" /></label>
          <label>Barcode / ISBN<input v-model.trim="form.barcode" required minlength="3" maxlength="32" /></label>
          <div class="inventory-form-row">
            <label>Price (USD)<input v-model.number="form.price" type="number" min="0.01" max="1000000" step="0.01" required /></label>
            <label>Stock on hand<input v-model.number="form.stock" type="number" min="0" max="1000000" step="1" required /></label>
          </div>
          <label>Cover style
            <select v-model="form.cover">
              <option v-for="cover in coverOptions" :key="cover" :value="cover">{{ cover.replace('cover-', '') }}</option>
            </select>
          </label>
          <p class="inventory-form-note">Stock starts at zero for new books. Sold copies are deducted automatically.</p>
          <button class="complete-sale-button" :disabled="isSaving">{{ isSaving ? 'Saving product…' : form.id ? 'Save product changes' : 'Add product' }} <span>→</span></button>
        </form>
      </aside>
    </div>
  </div>
</template>
