# Bookstore

A small, responsive bookstore storefront built with Vue 3, Vue Router, and Vite. Browse a curated selection of books, search titles and authors, filter by genre, sort by price, read sample reviews, add your own local reader review, and manage a shopping bag saved in browser local storage.

## Pages

- **Shop books** (`/`) — browse, search, filter, and sort the book collection.
- **Book details** (`/books/:id`) — read the synopsis, reader reviews, and add a review for any title.
- **Your bag** (`/basket`) — update quantities, remove books, and see shipping and order totals.
- **Our story** (`/about`) — learn about the bookshop.

Checkout is a local demo and does not collect payment details or submit a real order. Sample reviews are marked as examples; new reviews are stored only in the current browser.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`, or preview it with `npm run preview`.
