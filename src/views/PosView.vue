<script setup>
import { computed, onMounted, ref } from 'vue'
import PosNavigation from '../components/PosNavigation.vue'
import {
  addToRegister,
  books,
  clearRegisterCart,
  loadPosData,
  recordSale,
  registerCart,
  registerSales,
  removeFromRegister,
  setRegisterQuantity,
} from '../posStore'

const demoTaxRate = 0.08
const search = ref('')
const category = ref('All books')
const paymentMethod = ref('cash')
const cashReceived = ref(0)
const completedSale = ref(null)
const barcodeInput = ref('')
const scanMessage = ref('')
const isLoading = ref(true)
const checkoutPending = ref(false)
const posError = ref('')
const categories = computed(() => ['All books', ...new Set(books.value.map((book) => book.genre))])

const filteredBooks = computed(() => {
  const query = search.value.trim().toLowerCase()
  return books.value.filter((book) => {
    const matchesCategory = category.value === 'All books' || book.genre === category.value
    const matchesSearch = !query || `${book.title} ${book.author} ${book.genre}`.toLowerCase().includes(query)
    return matchesCategory && matchesSearch
  })
})

const saleItems = computed(() => registerCart.value.map((item) => ({
  ...item,
  book: books.value.find((book) => book.id === item.id),
})))
const subtotal = computed(() => Number(saleItems.value.reduce((sum, item) => sum + item.book.price * item.quantity, 0).toFixed(2)))
const tax = computed(() => Number((subtotal.value * demoTaxRate).toFixed(2)))
const total = computed(() => Number((subtotal.value + tax.value).toFixed(2)))
const changeDue = computed(() => Number(Math.max(0, Number(cashReceived.value || 0) - total.value).toFixed(2)))
const cashIsEnough = computed(() => paymentMethod.value !== 'cash' || Number(cashReceived.value || 0) >= total.value)
const canCompleteSale = computed(() => !isLoading.value && !checkoutPending.value && saleItems.value.length > 0 && cashIsEnough.value)
const recentSales = computed(() => registerSales.value.slice(0, 5))

function formatCount(count, singular) {
  return `${count} ${singular}${count === 1 ? '' : 's'}`
}

function quantityInSale(bookId) {
  const item = registerCart.value.find((entry) => entry.id === bookId)
  return item ? item.quantity : 0
}

function addBookToSale(book) {
  if (!addToRegister(book)) {
    scanMessage.value = book.stock < 1 ? `${book.title} is out of stock.` : `Only ${book.stock} copies of ${book.title} are in stock.`
    return
  }
  scanMessage.value = `${book.title} added to the sale.`
}

function scanBarcode() {
  const barcode = barcodeInput.value.trim().replace(/[\s-]/g, '').toUpperCase()
  if (!barcode) return

  const book = books.value.find((item) => item.barcode === barcode)
  if (!book) {
    scanMessage.value = `No product found for barcode ${barcodeInput.value.trim()}.`
    return
  }

  addBookToSale(book)
  if (book.stock > quantityInSale(book.id) - 1) barcodeInput.value = ''
}

async function loadRegister() {
  isLoading.value = true
  posError.value = ''
  try {
    await loadPosData()
  } catch (error) {
    posError.value = `Unable to connect to the POS database: ${error.message}`
  } finally {
    isLoading.value = false
  }
}

onMounted(loadRegister)

function formatPrice(price) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price)
}

function formatSaleDate(value) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value))
}

function printReceipt() {
  window.print()
}

async function completeSale() {
  if (!canCompleteSale.value) return

  checkoutPending.value = true
  posError.value = ''
  try {
    completedSale.value = await recordSale({
      items: saleItems.value,
      paymentMethod: paymentMethod.value,
      cashReceived: paymentMethod.value === 'cash' ? Number(cashReceived.value) : total.value,
    })
    clearRegisterCart()
    cashReceived.value = 0
  } catch (error) {
    posError.value = `Unable to save the sale to the POS database: ${error.message}`
  } finally {
    checkoutPending.value = false
  }
}

function startNewSale() {
  completedSale.value = null
  paymentMethod.value = 'cash'
}
</script>

<template>
  <div class="pos-page">
    <header class="pos-page-header">
      <div>
        <p class="eyebrow"><span>✳</span> STAFF REGISTER</p>
        <h1>Point of <em>sale.</em></h1>
        <p>Ring up a good read and send someone on their way.</p>
      </div>
      <div class="register-status"><i></i><span>Register open</span><strong>SQLITE DATABASE</strong></div>
    </header>

    <PosNavigation />

    <div v-if="posError" class="pos-error" role="alert">
      <p>{{ posError }}</p><button @click="loadRegister">Retry</button>
    </div>

    <div v-if="completedSale" class="pos-sale-complete" role="status">
      <div class="sale-check">✓</div>
      <div class="sale-confirm-copy">
        <p class="receipt-brand">bookstore<span>.</span></p>
        <p class="eyebrow">SALE COMPLETE · {{ completedSale.id }}</p>
        <h2>Thanks for a good day at the bookshop.</h2>
        <p>{{ formatSaleDate(completedSale.createdAt) }} <span>·</span> {{ completedSale.paymentMethod === 'cash' ? 'Cash' : 'Card (demo)' }} <span>·</span> Total {{ formatPrice(completedSale.total) }}</p>
        <p v-if="completedSale.paymentMethod === 'cash'">Cash {{ formatPrice(completedSale.cashReceived) }} <span>·</span> Change {{ formatPrice(completedSale.change) }}</p>
        <div class="receipt-detail-lines">
          <div v-for="item in completedSale.items" :key="item.id">
            <span>{{ item.title }} × {{ item.quantity }}</span><strong>{{ formatPrice(item.price * item.quantity) }}</strong>
          </div>
          <div><span>Subtotal</span><strong>{{ formatPrice(completedSale.subtotal) }}</strong></div>
          <div><span>Tax</span><strong>{{ formatPrice(completedSale.tax) }}</strong></div>
          <div class="receipt-detail-total"><span>Total</span><strong>{{ formatPrice(completedSale.total) }}</strong></div>
        </div>
      </div>
      <div class="receipt-actions">
        <button class="print-receipt-button" @click="printReceipt">Print receipt</button>
        <button class="new-sale-button" @click="startNewSale">Start a new sale <span>→</span></button>
      </div>
    </div>

    <div class="pos-layout">
      <section class="pos-catalog" aria-label="Book catalog for point of sale">
        <div class="pos-catalog-heading">
          <div><p class="eyebrow">THE SHELVES</p><h2>Choose books</h2></div>
          <span>{{ formatCount(filteredBooks.length, 'title') }}</span>
        </div>
        <label class="pos-search">
          <span aria-hidden="true">⌕</span>
          <input v-model="search" type="search" placeholder="Search title, author, genre..." aria-label="Search POS books" />
        </label>
        <form class="pos-barcode-form" @submit.prevent="scanBarcode">
          <label for="pos-barcode">Scan barcode or ISBN</label>
          <div><input id="pos-barcode" v-model="barcodeInput" type="text" autocomplete="off" placeholder="Scan, then press Enter" /><button type="submit">Add scan</button></div>
        </form>
        <p v-if="scanMessage" class="pos-scan-message" role="status">{{ scanMessage }}</p>
        <div class="pos-categories" aria-label="Filter POS books by genre">
          <button v-for="item in categories" :key="item" :class="{ selected: category === item }" @click="category = item">{{ item }}</button>
        </div>
        <div v-if="isLoading" class="pos-no-results">Connecting to the POS database…</div>
        <div v-else-if="filteredBooks.length" class="pos-product-grid">
          <article v-for="book in filteredBooks" :key="book.id" class="pos-product">
            <div class="pos-product-cover">
              <div class="book-cover pos-mini-cover" :class="book.cover" role="img" :aria-label="`${book.title} book cover`">
                <span class="cover-ornament">✳</span><span class="cover-title">{{ book.coverLabel }}</span>
                <span class="cover-author">{{ book.author }}</span><span class="cover-publisher">BOOKSTORE EDITIONS</span>
              </div>
            </div>
            <div class="pos-product-info">
              <span>{{ book.genre }}</span>
              <h3>{{ book.title }}</h3>
              <p>{{ book.author }}</p>
              <p class="pos-stock-label" :class="{ 'out-of-stock': book.stock === 0 }">{{ book.stock === 0 ? 'Out of stock' : `${book.stock} in stock` }}</p>
              <div><strong>{{ formatPrice(book.price) }}</strong><button :disabled="quantityInSale(book.id) >= book.stock" :aria-label="`Add ${book.title} to sale`" @click="addBookToSale(book)">{{ book.stock === 0 ? 'Unavailable' : quantityInSale(book.id) >= book.stock ? 'Max in sale' : 'Add' }} <span>＋</span></button></div>
            </div>
          </article>
        </div>
        <div v-else class="pos-no-results">No matching titles. Try another search.</div>
      </section>

      <aside class="pos-checkout" aria-label="Current sale">
        <div class="pos-checkout-header">
          <div><p class="eyebrow">AT THE COUNTER</p><h2>Current sale</h2></div>
          <span class="pos-item-count">{{ formatCount(registerCart.reduce((sum, item) => sum + item.quantity, 0), 'item') }}</span>
        </div>

        <div v-if="saleItems.length" class="pos-line-items">
          <article v-for="item in saleItems" :key="item.id" class="pos-line-item">
            <div class="book-cover pos-line-cover" :class="item.book.cover" role="img" :aria-label="`${item.book.title} book cover`">
              <span class="cover-ornament">✳</span><span class="cover-title">{{ item.book.coverLabel }}</span>
              <span class="cover-author">{{ item.book.author }}</span><span class="cover-publisher">BOOKSTORE EDITIONS</span>
            </div>
            <div class="pos-line-copy">
              <h3>{{ item.book.title }}</h3>
              <p>{{ formatPrice(item.book.price) }} each</p>
              <div class="pos-quantity">
                <button :aria-label="`Remove one ${item.book.title}`" :disabled="item.quantity <= 1" @click="setRegisterQuantity(item.id, item.quantity - 1)">−</button>
                <span>{{ item.quantity }}</span>
                <button :aria-label="`Add one ${item.book.title}`" :disabled="item.quantity >= item.book.stock" @click="setRegisterQuantity(item.id, item.quantity + 1)">＋</button>
              </div>
            </div>
            <div class="pos-line-total">
              <strong>{{ formatPrice(item.book.price * item.quantity) }}</strong>
              <button :aria-label="`Remove ${item.book.title} from sale`" @click="removeFromRegister(item.id)">×</button>
            </div>
          </article>
        </div>
        <div v-else class="pos-empty-sale">
          <span>♧</span><strong>Ready when you are.</strong><p>Add a book from the shelves to begin a sale.</p>
        </div>

        <div class="pos-totals">
          <div><span>Subtotal</span><strong>{{ formatPrice(subtotal) }}</strong></div>
          <div><span>Demo tax (8%)</span><strong>{{ formatPrice(tax) }}</strong></div>
          <div class="pos-grand-total"><span>Total due</span><strong>{{ formatPrice(total) }}</strong></div>
        </div>

        <fieldset class="pos-payment">
          <legend>Payment method</legend>
          <div>
            <button type="button" :class="{ selected: paymentMethod === 'cash' }" :aria-pressed="paymentMethod === 'cash'" @click="paymentMethod = 'cash'">Cash <span>▤</span></button>
            <button type="button" :class="{ selected: paymentMethod === 'card' }" :aria-pressed="paymentMethod === 'card'" @click="paymentMethod = 'card'">Card <span>▰</span></button>
          </div>
        </fieldset>

        <label v-if="paymentMethod === 'cash'" class="cash-received">Cash received
          <span><i>$</i><input v-model.number="cashReceived" type="number" min="0" step="0.01" :aria-label="`Cash received, total due ${formatPrice(total)}`" /></span>
        </label>
        <div v-if="paymentMethod === 'cash' && cashReceived >= total && total > 0" class="change-due">Change due <strong>{{ formatPrice(changeDue) }}</strong></div>
        <p v-if="paymentMethod === 'cash' && cashReceived > 0 && !cashIsEnough" class="cash-short">Still needed: {{ formatPrice(total - cashReceived) }}</p>

        <button class="complete-sale-button" :disabled="!canCompleteSale" @click="completeSale">
          {{ checkoutPending ? 'Saving sale…' : paymentMethod === 'card' ? 'Complete card sale' : 'Complete cash sale' }} <span>→</span>
        </button>
        <p class="pos-demo-note">Payments are simulated; no real payment is processed.</p>
      </aside>
    </div>

    <section v-if="recentSales.length" class="pos-recent-sales">
      <div class="pos-recent-heading"><div><p class="eyebrow">REGISTER HISTORY</p><h2>Recent sales</h2></div><span>{{ recentSales.length }} in POS database</span></div>
      <div class="pos-sales-list">
        <article v-for="sale in recentSales" :key="sale.id" class="pos-sale-row">
          <span class="sale-receipt-icon">▤</span>
          <div><strong>{{ sale.id }}</strong><span>{{ formatSaleDate(sale.createdAt) }} · {{ formatCount(sale.items.reduce((sum, item) => sum + item.quantity, 0), 'item') }}</span></div>
          <span class="sale-payment">{{ sale.paymentMethod === 'cash' ? 'Cash' : 'Card' }}</span>
          <strong class="sale-total">{{ formatPrice(sale.total) }}</strong>
        </article>
      </div>
    </section>
  </div>
</template>
