<template>
  <div class="about-page">
    <section class="about-hero">
      <div>
        <p class="eyebrow"><span>✳</span> A LITTLE ABOUT THIS BOOKSHOP</p>
        <h1>Books make the<br /><em>world feel wider.</em></h1>
        <p>We’re an independent little bookshop for readers who like a thoughtful recommendation, a cover worth keeping, and the feeling of finding exactly the right story.</p>
        <RouterLink class="dark-button" to="/">Meet the books <span>→</span></RouterLink>
      </div>
      <div class="about-illustration" aria-label="Illustration of books on a shelf">
        <span class="about-flower">✳</span>
        <div class="shelf-book shelf-book-one"><span>stories<br />to keep</span></div>
        <div class="shelf-book shelf-book-two"><span>the slow<br />good days</span></div>
        <div class="shelf-book shelf-book-three"><span>somewhere<br />wonderful</span></div>
        <div class="shelf-board"></div>
        <span class="about-sun">☼</span>
      </div>
    </section>

    <section class="about-values">
      <div class="values-intro">
        <p class="eyebrow">WHAT WE BELIEVE</p>
        <h2>A good bookshop<br />is a little bit <em>magic.</em></h2>
      </div>
      <article><span>01</span><div>♡</div><h3>Picked by people</h3><p>Every title earns its place on our shelf. No endless scroll, just books we’re genuinely excited to hand you.</p></article>
      <article><span>02</span><div>✳</div><h3>Room for every story</h3><p>New voices, old favorites, big ideas, gentle reads. There’s no one right way to be a reader.</p></article>
      <article><span>03</span><div>☼</div><h3>Good things take time</h3><p>Take your time choosing. Take your book home. Let a sentence stay with you for a while.</p></article>
    </section>

    <section class="about-quote">
      <span>“</span>
      <blockquote>Somewhere, something incredible is waiting to be known.</blockquote>
      <cite>— Carl Sagan</cite>
    </section>
  </div>
</template>

<script setup>
import { RouterLink } from 'vue-router'
</script>
