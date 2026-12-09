import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { books as catalogBooks } from '../src/books.js'

const serverDirectory = dirname(fileURLToPath(import.meta.url))
const projectDirectory = resolve(serverDirectory, '..')
const dataDirectory = resolve(projectDirectory, 'data')
const databasePath = resolve(process.env.POS_DATABASE_PATH || resolve(dataDirectory, 'pos.sqlite'))
const port = Number(process.env.POS_API_PORT || 3001)
const taxRate = 0.08

mkdirSync(dirname(databasePath), { recursive: true })

const database = new DatabaseSync(databasePath)
database.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS pos_books (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    genre TEXT NOT NULL,
    price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
    cover TEXT NOT NULL,
    cover_label TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pos_sales (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    subtotal_cents INTEGER NOT NULL,
    tax_cents INTEGER NOT NULL,
    total_cents INTEGER NOT NULL,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'card')),
    cash_received_cents INTEGER NOT NULL,
    change_cents INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pos_sale_items (
    id INTEGER PRIMARY KEY,
    sale_id TEXT NOT NULL REFERENCES pos_sales(id) ON DELETE CASCADE,
    book_id TEXT NOT NULL REFERENCES pos_books(id),
    title TEXT NOT NULL,
    unit_price_cents INTEGER NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    UNIQUE (sale_id, book_id)
  );
  CREATE INDEX IF NOT EXISTS pos_sales_created_at_idx ON pos_sales(created_at);
`)

const insertBook = database.prepare(`
  INSERT INTO pos_books (id, title, author, genre, price_cents, cover, cover_label)
  VALUES (?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    title = excluded.title,
    author = excluded.author,
    genre = excluded.genre,
    price_cents = excluded.price_cents,
    cover = excluded.cover,
    cover_label = excluded.cover_label
`)

for (const book of catalogBooks) {
  insertBook.run(
    book.id,
    book.title,
    book.author,
    book.genre,
    Math.round(book.price * 100),
    book.cover,
    book.coverLabel,
  )
}

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function toMoney(cents) {
  return cents / 100
}

function getSale(id) {
  const sale = database.prepare(`
    SELECT id, created_at, subtotal_cents, tax_cents, total_cents,
      payment_method, cash_received_cents, change_cents
    FROM pos_sales
    WHERE id = ?
  `).get(id)

  if (!sale) return null

  const items = database.prepare(`
    SELECT book_id, title, unit_price_cents, quantity
    FROM pos_sale_items
    WHERE sale_id = ?
    ORDER BY id
  `).all(id).map((item) => ({
    id: item.book_id,
    title: item.title,
    price: toMoney(item.unit_price_cents),
    quantity: item.quantity,
  }))

  return {
    id: sale.id,
    createdAt: sale.created_at,
    items,
    subtotal: toMoney(sale.subtotal_cents),
    tax: toMoney(sale.tax_cents),
    total: toMoney(sale.total_cents),
    paymentMethod: sale.payment_method,
    cashReceived: toMoney(sale.cash_received_cents),
    change: toMoney(sale.change_cents),
  }
}

function getRecentSales() {
  const sales = database.prepare(`
    SELECT id FROM pos_sales
    ORDER BY created_at DESC
    LIMIT 20
  `).all()

  return sales.map((sale) => getSale(sale.id))
}

function createSale(body) {
  if (!body || typeof body !== 'object' || !Array.isArray(body.items) ||
      body.items.length < 1 || body.items.length > 100) {
    throw new HttpError(400, 'Add at least one book to the sale.')
  }

  if (!['cash', 'card'].includes(body.paymentMethod)) {
    throw new HttpError(400, 'Choose cash or card as the payment method.')
  }

  const findBook = database.prepare('SELECT id, title, price_cents FROM pos_books WHERE id = ?')
  const itemIds = new Set()
  const items = body.items.map((item) => {
    if (!item || typeof item.id !== 'string' || !Number.isInteger(item.quantity) ||
        item.quantity < 1 || item.quantity > 1000 || itemIds.has(item.id)) {
      throw new HttpError(400, 'Sale items must have unique book IDs and quantities from 1 to 1000.')
    }

    itemIds.add(item.id)
    const book = findBook.get(item.id)
    if (!book) throw new HttpError(400, `Book "${item.id}" is not available in the POS catalog.`)
    return { book, quantity: item.quantity }
  })

  const subtotalCents = items.reduce((sum, item) => sum + item.book.price_cents * item.quantity, 0)
  const taxCents = Math.round(subtotalCents * taxRate)
  const totalCents = subtotalCents + taxCents
  let cashReceivedCents = totalCents

  if (body.paymentMethod === 'cash') {
    if (typeof body.cashReceived !== 'number' || !Number.isFinite(body.cashReceived) || body.cashReceived < 0) {
      throw new HttpError(400, 'Enter a valid amount of cash received.')
    }
    cashReceivedCents = Math.round(body.cashReceived * 100)
    if (cashReceivedCents < totalCents) throw new HttpError(400, 'Cash received is less than the amount due.')
  }

  const sale = {
    id: `POS-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${randomUUID().slice(0, 8).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    items,
    subtotalCents,
    taxCents,
    totalCents,
    paymentMethod: body.paymentMethod,
    cashReceivedCents,
    changeCents: cashReceivedCents - totalCents,
  }

  const insertSale = database.prepare(`
    INSERT INTO pos_sales (
      id, created_at, subtotal_cents, tax_cents, total_cents,
      payment_method, cash_received_cents, change_cents
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const insertItem = database.prepare(`
    INSERT INTO pos_sale_items (sale_id, book_id, title, unit_price_cents, quantity)
    VALUES (?, ?, ?, ?, ?)
  `)

  database.exec('BEGIN IMMEDIATE')
  try {
    insertSale.run(
      sale.id,
      sale.createdAt,
      sale.subtotalCents,
      sale.taxCents,
      sale.totalCents,
      sale.paymentMethod,
      sale.cashReceivedCents,
      sale.changeCents,
    )
    for (const item of sale.items) {
      insertItem.run(sale.id, item.book.id, item.book.title, item.book.price_cents, item.quantity)
    }
    database.exec('COMMIT')
  } catch (error) {
    database.exec('ROLLBACK')
    throw error
  }

  return getSale(sale.id)
}

function sendJson(response, status, value) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
  response.end(JSON.stringify(value))
}

async function readJson(request) {
  const chunks = []
  let size = 0

  for await (const chunk of request) {
    size += chunk.length
    if (size > 32_768) throw new HttpError(413, 'Request body is too large.')
    chunks.push(chunk)
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new HttpError(400, 'Request body must be valid JSON.')
  }
}

async function handleRequest(request, response) {
  const { pathname } = new URL(request.url, 'http://localhost')

  if (request.method === 'GET' && pathname === '/api/pos/books') {
    const books = database.prepare(`
      SELECT id, title, author, genre, price_cents, cover, cover_label
      FROM pos_books
      ORDER BY title
    `).all().map((book) => ({
      id: book.id,
      title: book.title,
      author: book.author,
      genre: book.genre,
      price: toMoney(book.price_cents),
      cover: book.cover,
      coverLabel: book.cover_label,
    }))
    sendJson(response, 200, books)
    return
  }

  if (request.method === 'GET' && pathname === '/api/pos/sales') {
    sendJson(response, 200, getRecentSales())
    return
  }

  if (request.method === 'POST' && pathname === '/api/pos/sales') {
    const sale = createSale(await readJson(request))
    sendJson(response, 201, sale)
    return
  }

  sendJson(response, 404, { error: 'POS API route not found.' })
}

const server = createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    if (error instanceof HttpError) {
      sendJson(response, error.status, { error: error.message })
      return
    }

    console.error('POS API request failed:', error)
    sendJson(response, 500, { error: 'POS database request failed.' })
  })
})

server.listen(port, '127.0.0.1', () => {
  console.log(`POS API listening on http://127.0.0.1:${port}`)
  console.log(`POS SQLite database: ${databasePath}`)
})

function closeServer() {
  server.close(() => {
    database.close()
    process.exit(0)
  })
}

process.on('SIGINT', closeServer)
process.on('SIGTERM', closeServer)
