# Bookstore

A small, responsive bookstore storefront built with Vue 3, Vue Router, and Vite. Browse a curated selection of books, search titles and authors, filter by genre, sort by price, read sample reviews, add your own local reader review, and manage a shopping bag saved in browser local storage.

## Pages

- **Shop books** (`/`) — browse, search, filter, and sort the book collection.
- **Book details** (`/books/:id`) — read the synopsis, reader reviews, and add a review for any title.
- **Your bag** (`/basket`) — update quantities, remove books, and see shipping and order totals.
- **Point of sale** (`/pos`) — search and add books to a separate register sale, accept demo cash/card checkout, calculate change, and view recent local sales.
- **Our story** (`/about`) — learn about the bookshop.

Online checkout and POS payments are local demos; neither collects payment details nor submits real orders. The POS uses an illustrative 8% tax rate that should be configured for the store's location before real use. The register cart and recent sales are stored in the current browser, separately from the online shopping bag. Sample reviews are marked as examples; new reviews are stored only in the current browser.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`, or preview it with `npm run preview`.
