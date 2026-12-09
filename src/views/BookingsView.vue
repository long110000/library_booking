<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { bookings, cancelBooking } from '../bookingStore'

const orderedBookings = computed(() => [...bookings.value].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)))

function formatDate(value) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('en', { weekday: 'short', month: 'long', day: 'numeric' })
}
</script>

<template>
  <div class="page-content inner-page">
    <section class="page-intro">
      <p class="eyebrow"><span class="eyebrow-spark">✳</span> YOUR LITTLE PLANS</p>
      <h1>Good things, <em>lined up.</em></h1>
      <p>All your reserved corners in one place. Make a plan, then make it yours.</p>
    </section>

    <div class="bookings-layout">
      <section class="booking-list">
        <div class="list-heading">
          <div><h2>Coming up</h2><p>{{ orderedBookings.length }} {{ orderedBookings.length === 1 ? 'reservation' : 'reservations' }}</p></div>
          <span class="list-calendar">▦</span>
        </div>

        <div v-if="orderedBookings.length" class="booking-items">
          <article v-for="booking in orderedBookings" :key="booking.id" class="booking-card">
            <div class="booking-date">
              <span>{{ new Date(`${booking.date}T12:00:00`).toLocaleDateString('en', { month: 'short' }).toUpperCase() }}</span>
              <strong>{{ new Date(`${booking.date}T12:00:00`).getDate() }}</strong>
              <span>{{ new Date(`${booking.date}T12:00:00`).toLocaleDateString('en', { weekday: 'short' }) }}</span>
            </div>
            <img class="booking-thumb" :src="booking.image" :alt="booking.title" />
            <div class="booking-info">
              <span class="booking-category">{{ booking.category }}</span>
              <h3>{{ booking.title }}</h3>
              <p>⌖ {{ booking.location }}</p>
              <p>◷ {{ formatDate(booking.date) }} · {{ booking.time }}</p>
            </div>
            <button class="cancel-button" :aria-label="`Cancel ${booking.title} booking`" @click="cancelBooking(booking.id)">Cancel</button>
          </article>
        </div>
        <div v-else class="empty-bookings">
          <div class="empty-illustration"><span>☼</span><i></i><b></b></div>
          <h3>Your next good idea needs a place.</h3>
          <p>You don’t have any reservations yet. Find a space that feels right and make it yours.</p>
          <RouterLink class="primary-button" to="/">Explore spaces <span>↗</span></RouterLink>
        </div>
      </section>

      <aside class="booking-aside">
        <div class="aside-card">
          <span class="aside-icon">✳</span>
          <p class="eyebrow">A FRIENDLY REMINDER</p>
          <h3>Plans change.<br /><em>That’s okay.</em></h3>
          <p>You can cancel a space any time from this page. Just give someone else a chance to find their good place.</p>
        </div>
        <div class="hours-card">
          <div class="hours-heading"><span>☼</span><strong>Library hours</strong></div>
          <div><span>Monday – Friday</span><strong>8:00 AM – 9:00 PM</strong></div>
          <div><span>Saturday – Sunday</span><strong>9:00 AM – 6:00 PM</strong></div>
          <p><i></i> The library is open today</p>
        </div>
      </aside>
    </div>
  </div>
</template>
