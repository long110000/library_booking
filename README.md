# Bookstore

A small, responsive bookstore storefront built with Vue 3, Vue Router, and Vite. Browse a curated selection of books, search titles and authors, filter by genre, sort by price, read sample reviews, add your own local reader review, and manage a shopping bag saved in browser local storage.

## Pages

- **Shop books** (`/`) — browse, search, filter, and sort the book collection.
- **Book details** (`/books/:id`) — read the synopsis, reader reviews, and add a review for any title.
- **Your bag** (`/basket`) — update quantities, remove books, and see shipping and order totals.
- **Point of sale** (`/pos`) — search and add books to a separate register sale, accept demo cash/card checkout, calculate change, and view recent sales stored in SQLite.
- **Our story** (`/about`) — learn about the bookshop.

Online checkout and POS payments are demos; neither collects payment details nor processes real payments. POS books and completed sales are stored in the independent SQLite database at `data/pos.sqlite`, separate from the online shopping bag. The POS uses an illustrative 8% tax rate that should be configured for the store's location before real use. Sample reviews are marked as examples; new reviews are stored only in the current browser.

## Run locally

Use Node.js 22.12 or newer. Install dependencies once:

```sh
npm install
```

Start the POS API and the Vue app in two terminals:

```sh
npm run dev:api
```

```sh
npm run dev
```

The API creates `data/pos.sqlite` on first launch and seeds its POS catalog from the bookstore catalog. For a production build, run `npm run build`, then start `npm run start:api` and `npm run preview` in separate terminals.
