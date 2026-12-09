<script setup>
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="page-content inner-page about-page">
    <section class="about-hero">
      <div class="about-copy">
        <p class="eyebrow"><span class="eyebrow-spark">✳</span> A LIBRARY FOR EVERY KIND OF CURIOUS</p>
        <h1>More than books.<br /><em>A place to belong.</em></h1>
        <p>Bookstore is your neighborhood’s shared living room for learning, making, and finding a little room to think.</p>
        <RouterLink class="primary-button" to="/">Come find your spot <span>↗</span></RouterLink>
      </div>
      <div class="about-photo">
        <img src="https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=85" alt="A welcoming library filled with books and natural light" />
        <span class="photo-caption">A little more room for everyone.</span>
        <span class="photo-doodle">✳</span>
      </div>
    </section>

    <section class="about-values">
      <div class="value-intro"><p class="eyebrow">OUR KIND OF PLACE</p><h2>Come as you are.<br /><em>Leave a little bigger.</em></h2></div>
      <article class="value-card"><span>01</span><div class="value-icon">☼</div><h3>Room for everyone</h3><p>Quiet corners, shared tables, accessible spaces, and a warm welcome for every neighbor.</p></article>
      <article class="value-card"><span>02</span><div class="value-icon">✳</div><h3>Made for making</h3><p>Learn a new thing, try an old idea, or borrow the tools to make something all your own.</p></article>
      <article class="value-card"><span>03</span><div class="value-icon">♡</div><h3>Better together</h3><p>Find your people, share what you know, and feel at home in a place that belongs to us all.</p></article>
    </section>

    <section class="visit-banner">
      <div><p class="eyebrow">YOUR NEIGHBORHOOD LIBRARY</p><h2>There’s a place for you here.</h2><p>Drop in, stay awhile, and see what you discover.</p></div>
      <div class="visit-hours"><span>OPEN EVERY DAY</span><strong>8 AM <i>—</i> 9 PM</strong><small>Weekend hours may vary</small></div>
      <RouterLink to="/">Explore the spaces <span>↗</span></RouterLink>
    </section>
  </div>
</template>
