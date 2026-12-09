<script setup>
import { RouterLink, useRoute } from 'vue-router'

const route = useRoute()
</script>

<template>
  <nav class="pos-subnav" aria-label="POS sections">
    <RouterLink to="/pos" :class="{ active: route.name === 'pos' }">Register</RouterLink>
    <RouterLink to="/pos/inventory" :class="{ active: route.name === 'pos-inventory' }">Inventory</RouterLink>
    <RouterLink to="/pos/reports" :class="{ active: route.name === 'pos-reports' }">Reports</RouterLink>
  </nav>
</template>
