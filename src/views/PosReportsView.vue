<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import PosNavigation from '../components/PosNavigation.vue'
import { loadPosReports } from '../posStore'

const period = ref('daily')
const report = ref(null)
const isLoading = ref(true)
const errorMessage = ref('')
let requestNumber = 0

const rows = computed(() => report.value ? report.value.rows : [])
const chartRows = computed(() => rows.value.slice(0, 7).reverse())
const maxRevenue = computed(() => Math.max(1, ...rows.value.map((row) => row.revenue)))
const chartMaxRevenue = computed(() => Math.max(1, ...chartRows.value.map((row) => row.revenue)))
const chartPeaks = computed(() => {
  const peakRevenue = Math.max(0, ...chartRows.value.map((row) => row.revenue))
  return chartRows.value.filter((row) => row.revenue === peakRevenue)
})
const chartPeak = computed(() => chartPeaks.value[0] || null)
const chartPeakPeriods = computed(() => new Set(chartPeaks.value.map((row) => row.period)))
const averageSale = computed(() => report.value && report.value.sales
  ? report.value.revenue / report.value.sales
  : 0)

async function loadReport() {
  const requestId = ++requestNumber
  isLoading.value = true
  errorMessage.value = ''
  try {
    const result = await loadPosReports(period.value)
    if (requestId === requestNumber) report.value = result
  } catch (error) {
    if (requestId === requestNumber) errorMessage.value = `Unable to load sales report: ${error.message}`
  } finally {
    if (requestId === requestNumber) isLoading.value = false
  }
}

onMounted(loadReport)
watch(period, loadReport)

function formatPrice(price) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price)
}

function formatChartValue(price) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(price)
}

function formatPeriod(value) {
  const date = getPeriodDate(value)
  return new Intl.DateTimeFormat('en', value.length === 7
    ? { month: 'long', year: 'numeric' }
    : { month: 'short', day: 'numeric', year: 'numeric' },
  ).format(date)
}

function getPeriodDate(value) {
  return new Date(value.length === 7 ? `${value}-01T00:00:00` : `${value}T00:00:00`)
}

function formatPeriodMonth(value) {
  return new Intl.DateTimeFormat('en', { month: 'short' }).format(getPeriodDate(value))
}

function formatPeriodMark(value) {
  const date = getPeriodDate(value)
  return value.length === 7 ? date.getFullYear() : String(date.getDate()).padStart(2, '0')
}

function formatPeriodYear(value) {
  return getPeriodDate(value).getFullYear()
}

function formatChartPeriod(value) {
  const date = new Date(value.length === 7 ? `${value}-01T00:00:00` : `${value}T00:00:00`)
  return new Intl.DateTimeFormat('en', value.length === 7
    ? { month: 'short' }
    : { month: 'short', day: 'numeric' },
  ).format(date)
}
</script>

<template>
  <div class="pos-page pos-reports-page">
    <header class="pos-page-header">
      <div>
        <p class="eyebrow"><span>✳</span> STAFF REGISTER</p>
        <h1>Stories in the <em>numbers.</em></h1>
        <p>See how the bookshop is doing, one sale at a time.</p>
      </div>
      <div class="register-status"><i></i><span>POS sales</span><strong>SQLITE</strong></div>
    </header>

    <PosNavigation />

    <div v-if="errorMessage" class="pos-error" role="alert">
      <p>{{ errorMessage }}</p><button @click="loadReport">Retry</button>
    </div>

    <div class="reports-toolbar">
      <div class="reports-toolbar-copy">
        <p class="eyebrow">SALES OVERVIEW</p>
        <h2>{{ period === 'daily' ? 'Daily report' : 'Monthly report' }}</h2>
        <p>Every good day at the counter, in one clear view.</p>
      </div>
      <div class="reports-period-switch" role="group" aria-label="Report time period">
        <button :class="{ selected: period === 'daily' }" :aria-pressed="period === 'daily'" @click="period = 'daily'">Daily · 30 days</button>
        <button :class="{ selected: period === 'monthly' }" :aria-pressed="period === 'monthly'" @click="period = 'monthly'">Monthly · 12 months</button>
      </div>
    </div>

    <div v-if="isLoading" class="pos-no-results">Loading sales report…</div>
    <template v-else-if="report">
      <section class="reports-summary" aria-label="Sales totals">
        <article class="report-stat report-stat-featured">
          <div class="report-stat-label">
            <span>Total revenue</span>
            <span class="report-stat-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M4 17 10 11l4 4 6-8" /><path d="M14 7h6v6" /></svg>
            </span>
          </div>
          <strong>{{ formatPrice(report.revenue) }}</strong>
          <small>Before fees and expenses</small>
        </article>
        <article class="report-stat">
          <div class="report-stat-label">
            <span>Completed sales</span>
            <span class="report-stat-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M6 4.5h12v15l-3-1.6-3 1.6-3-1.6-3 1.6z" /><path d="M9 9h6M9 13h4" /></svg>
            </span>
          </div>
          <strong>{{ report.sales }}</strong>
          <small>{{ period === 'daily' ? 'Last 30 days' : 'Last 12 months' }}</small>
        </article>
        <article class="report-stat">
          <div class="report-stat-label">
            <span>Books sold</span>
            <span class="report-stat-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h13v17H7a2.5 2.5 0 0 1-2.5-2.5z" /><path d="M4.5 5.5v12M8.5 7h7M8.5 10h7" /></svg>
            </span>
          </div>
          <strong>{{ report.unitsSold }}</strong>
          <small>Across completed sales</small>
        </article>
        <article class="report-stat">
          <div class="report-stat-label">
            <span>Average sale</span>
            <span class="report-stat-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" /><path d="M14.7 8.8c-.5-.6-1.3-.9-2.4-.9-1.3 0-2.2.6-2.2 1.6 0 2.5 4.8 1.1 4.8 4 0 1.1-1 1.9-2.5 1.9-1 0-2-.4-2.6-1.1M12 6.5v11" /></svg>
            </span>
          </div>
          <strong>{{ formatPrice(averageSale) }}</strong>
          <small>Revenue per sale</small>
        </article>
      </section>

      <section v-if="chartRows.length" class="reports-chart" aria-label="Revenue trend">
        <div class="reports-chart-heading">
          <div><p class="eyebrow">THE RHYTHM OF SALES</p><h2>Revenue over time</h2></div>
          <div class="reports-chart-meta">
            <span class="reports-chart-window">UP TO 7 {{ period === 'daily' ? 'DAYS' : 'MONTHS' }}</span>
            <span v-if="chartPeak" class="reports-chart-peak">
              <i aria-hidden="true">✦</i>
              Peak ·
              <template v-if="chartPeaks.length > 1">{{ chartPeaks.length }} tied periods</template>
              <template v-else>{{ formatChartPeriod(chartPeak.period) }}</template>
              · {{ formatPrice(chartPeak.revenue) }}
            </span>
          </div>
        </div>
        <div
          class="reports-chart-bars"
          role="img"
          :aria-label="`Revenue across ${chartRows.length} active ${period === 'daily' ? 'days' : 'months'}.`"
        >
          <div
            v-for="row in chartRows"
            :key="row.period"
            class="reports-chart-column"
            :class="{ 'is-peak': chartPeakPeriods.has(row.period) }"
            :title="`${formatPeriod(row.period)} · ${formatPrice(row.revenue)}`"
          >
            <span class="reports-chart-value">{{ formatChartValue(row.revenue) }}</span>
            <div class="reports-chart-track">
              <i :style="{ height: `${Math.max(8, row.revenue / chartMaxRevenue * 100)}%` }"></i>
            </div>
            <span>{{ formatChartPeriod(row.period) }}</span>
          </div>
        </div>
      </section>

      <section class="reports-breakdown" aria-label="Sales by period">
        <div class="reports-breakdown-heading">
          <div><p class="eyebrow">PERIOD BREAKDOWN</p><h2>{{ period === 'daily' ? 'Day by day' : 'Month by month' }}</h2></div>
          <span>{{ rows.length }} {{ rows.length === 1 ? 'period' : 'periods' }}</span>
        </div>
        <div v-if="rows.length" class="report-table">
          <div class="report-table-heading"><span>{{ period === 'daily' ? 'Date' : 'Month' }}</span><span>Sales</span><span>Books</span><span>Revenue</span></div>
          <article
            v-for="row in rows"
            :key="row.period"
            class="report-row"
            :class="{ 'is-peak': chartPeakPeriods.has(row.period) }"
          >
            <time class="report-date" :class="{ 'is-month': period === 'monthly' }" :datetime="row.period" :aria-label="formatPeriod(row.period)">
              <span>{{ formatPeriodMonth(row.period) }}</span>
              <strong>{{ formatPeriodMark(row.period) }}</strong>
              <small v-if="period === 'daily'">{{ formatPeriodYear(row.period) }}</small>
            </time>
            <span class="report-count">{{ row.sales }}</span>
            <span class="report-count report-count-books">{{ row.unitsSold }}</span>
            <div class="report-revenue">
              <strong>{{ formatPrice(row.revenue) }}</strong>
              <div class="report-revenue-track"><i :style="{ width: `${Math.max(3, row.revenue / maxRevenue * 100)}%` }"></i></div>
            </div>
          </article>
        </div>
        <div v-else class="reports-empty"><span>▤</span><strong>No sales in this period yet.</strong><p>Completed POS sales will appear here automatically.</p></div>
      </section>
    </template>
  </div>
</template>
