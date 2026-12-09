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
    cover_label TEXT NOT NULL,
    barcode TEXT,
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)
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

function ensureColumn(table, column, definition) {
  const columns = database.prepare(`PRAGMA table_info(${table})`).all()
  if (!columns.some((entry) => entry.name === column)) {
    database.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
  }
}

ensureColumn('pos_books', 'barcode', 'TEXT')
ensureColumn('pos_books', 'stock', 'INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)')
database.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS pos_books_barcode_unique
  ON pos_books(barcode)
  WHERE barcode IS NOT NULL AND barcode <> '';
`)

const insertBook = database.prepare(`
  INSERT INTO pos_books (id, title, author, genre, price_cents, cover, cover_label, barcode, stock)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
  ON CONFLICT(id) DO NOTHING
`)
const addMissingBarcode = database.prepare(`
  UPDATE pos_books
  SET barcode = ?
  WHERE id = ? AND (barcode IS NULL OR barcode = '')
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
    book.isbn,
  )
  addMissingBarcode.run(book.isbn, book.id)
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

function getProduct(id) {
  const book = database.prepare(`
    SELECT id, title, author, genre, price_cents, cover, cover_label, barcode, stock
    FROM pos_books
    WHERE id = ?
  `).get(id)

  if (!book) return null
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    genre: book.genre,
    price: toMoney(book.price_cents),
    cover: book.cover,
    coverLabel: book.cover_label,
    barcode: book.barcode,
    stock: book.stock,
  }
}

function listProducts() {
  return database.prepare('SELECT id FROM pos_books ORDER BY title COLLATE NOCASE')
    .all().map(({ id }) => getProduct(id))
}

function validateProduct(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Product details are required.')
  }

  const title = typeof body.title === 'string' ? body.title.trim() : ''
  const author = typeof body.author === 'string' ? body.author.trim() : ''
  const genre = typeof body.genre === 'string' ? body.genre.trim() : ''
  const barcodeText = typeof body.barcode === 'string' ? body.barcode.trim() : ''
  const barcode = barcodeText.replace(/[\s-]/g, '').toUpperCase()

  if (!title || title.length > 160) throw new HttpError(400, 'Title is required and must be 160 characters or fewer.')
  if (!author || author.length > 120) throw new HttpError(400, 'Author is required and must be 120 characters or fewer.')
  if (!genre || genre.length > 60) throw new HttpError(400, 'Genre is required and must be 60 characters or fewer.')
  if (!/^[a-zA-Z0-9 -]{3,32}$/.test(barcodeText) || barcode.length < 3) {
    throw new HttpError(400, 'Barcode/ISBN must be 3 to 32 letters or digits.')
  }
  if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price <= 0 || body.price > 1000000) {
    throw new HttpError(400, 'Price must be greater than $0 and no more than $1,000,000.')
  }
  if (!Number.isInteger(body.stock) || body.stock < 0 || body.stock > 1000000) {
    throw new HttpError(400, 'Stock must be a whole number between 0 and 1,000,000.')
  }

  const covers = new Set(catalogBooks.map((book) => book.cover))
  const cover = covers.has(body.cover) ? body.cover : 'cover-green'
  const coverLabel = typeof body.coverLabel === 'string' && body.coverLabel.trim()
    ? body.coverLabel.trim().slice(0, 100)
    : title.toUpperCase()

  return {
    title,
    author,
    genre,
    barcode,
    priceCents: Math.round(body.price * 100),
    stock: body.stock,
    cover,
    coverLabel,
  }
}

function ensureUniqueBarcode(barcode, excludedId = '') {
  const duplicate = database.prepare('SELECT id FROM pos_books WHERE barcode = ? AND id != ?').get(barcode, excludedId)
  if (duplicate) throw new HttpError(409, 'That barcode/ISBN is already assigned to another product.')
}

function createProduct(body) {
  const product = validateProduct(body)
  ensureUniqueBarcode(product.barcode)

  const id = `custom-${randomUUID()}`
  database.prepare(`
    INSERT INTO pos_books (id, title, author, genre, price_cents, cover, cover_label, barcode, stock)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    product.title,
    product.author,
    product.genre,
    product.priceCents,
    product.cover,
    product.coverLabel,
    product.barcode,
    product.stock,
  )

  return getProduct(id)
}

function updateProduct(id, body) {
  const product = validateProduct(body)
  if (!getProduct(id)) throw new HttpError(404, 'Product not found.')
  ensureUniqueBarcode(product.barcode, id)

  database.prepare(`
    UPDATE pos_books
    SET title = ?, author = ?, genre = ?, price_cents = ?, cover = ?,
      cover_label = ?, barcode = ?, stock = ?
    WHERE id = ?
  `).run(
    product.title,
    product.author,
    product.genre,
    product.priceCents,
    product.cover,
    product.coverLabel,
    product.barcode,
    product.stock,
    id,
  )

  return getProduct(id)
}

function getReports(period) {
  const reportOptions = {
    daily: {
      groupBy: 'date(created_at)',
      where: "date(created_at) >= date('now', '-29 days')",
    },
    monthly: {
      groupBy: "strftime('%Y-%m', created_at)",
      where: "strftime('%Y-%m', created_at) >= strftime('%Y-%m', 'now', '-11 months')",
    },
  }
  const option = reportOptions[period]
  if (!option) throw new HttpError(400, 'Report period must be daily or monthly.')

  const rows = database.prepare(`
    SELECT ${option.groupBy} AS period, COUNT(*) AS sale_count,
      SUM(total_cents) AS revenue_cents, SUM(tax_cents) AS tax_cents,
      SUM((SELECT SUM(quantity) FROM pos_sale_items WHERE sale_id = pos_sales.id)) AS units_sold
    FROM pos_sales
    WHERE ${option.where}
    GROUP BY period
    ORDER BY period DESC
  `).all().map((row) => ({
    period: row.period,
    sales: row.sale_count,
    revenue: toMoney(row.revenue_cents),
    tax: toMoney(row.tax_cents),
    unitsSold: row.units_sold,
  }))

  return {
    period,
    sales: rows.reduce((total, row) => total + row.sales, 0),
    revenue: Number(rows.reduce((total, row) => total + row.revenue, 0).toFixed(2)),
    unitsSold: rows.reduce((total, row) => total + row.unitsSold, 0),
    rows,
  }
}

function createSale(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || !Array.isArray(body.items) ||
      body.items.length < 1 || body.items.length > 100) {
    throw new HttpError(400, 'Add at least one book to the sale.')
  }

  if (!['cash', 'card'].includes(body.paymentMethod)) {
    throw new HttpError(400, 'Choose cash or card as the payment method.')
  }

  const itemIds = new Set()
  for (const item of body.items) {
    if (!item || typeof item.id !== 'string' || !Number.isInteger(item.quantity) ||
        item.quantity < 1 || item.quantity > 1000 || itemIds.has(item.id)) {
      throw new HttpError(400, 'Sale items must have unique book IDs and quantities from 1 to 1000.')
    }
    itemIds.add(item.id)
  }

  if (body.paymentMethod === 'cash' &&
      (typeof body.cashReceived !== 'number' || !Number.isFinite(body.cashReceived) || body.cashReceived < 0)) {
    throw new HttpError(400, 'Enter a valid amount of cash received.')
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
  const decrementStock = database.prepare(`
    UPDATE pos_books
    SET stock = stock - ?
    WHERE id = ? AND stock >= ?
  `)
  let saleId

  database.exec('BEGIN IMMEDIATE')
  try {
    const findBook = database.prepare(`
      SELECT id, title, price_cents, stock
      FROM pos_books
      WHERE id = ?
    `)
    const items = body.items.map((item) => {
      const book = findBook.get(item.id)
      if (!book) throw new HttpError(400, `Book "${item.id}" is not available in the POS catalog.`)
      if (book.stock < item.quantity) {
        throw new HttpError(409, `Not enough stock for "${book.title}". Only ${book.stock} remain.`)
      }
      return { book, quantity: item.quantity }
    })

    const subtotalCents = items.reduce((sum, item) => sum + item.book.price_cents * item.quantity, 0)
    const taxCents = Math.round(subtotalCents * taxRate)
    const totalCents = subtotalCents + taxCents
    const cashReceivedCents = body.paymentMethod === 'cash'
      ? Math.round(body.cashReceived * 100)
      : totalCents
    if (!Number.isSafeInteger(cashReceivedCents)) {
      throw new HttpError(400, 'Cash received amount is too large.')
    }
    if (cashReceivedCents < totalCents) throw new HttpError(400, 'Cash received is less than the amount due.')

    const now = new Date()
    const sale = {
      id: `POS-${now.toISOString().slice(0, 10).replaceAll('-', '')}-${randomUUID().slice(0, 8).toUpperCase()}`,
      createdAt: now.toISOString(),
      items,
      subtotalCents,
      taxCents,
      totalCents,
      paymentMethod: body.paymentMethod,
      cashReceivedCents,
      changeCents: cashReceivedCents - totalCents,
    }
    saleId = sale.id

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
      const result = decrementStock.run(item.quantity, item.book.id, item.quantity)
      if (result.changes !== 1) {
        throw new HttpError(409, `Stock changed while selling "${item.book.title}". Refresh inventory and try again.`)
      }
    }
    database.exec('COMMIT')
  } catch (error) {
    database.exec('ROLLBACK')
    throw error
  }

  return getSale(saleId)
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
    sendJson(response, 200, listProducts())
    return
  }

  if (request.method === 'POST' && pathname === '/api/pos/books') {
    sendJson(response, 201, createProduct(await readJson(request)))
    return
  }

  const productMatch = pathname.match(/^\/api\/pos\/books\/([^/]+)$/)
  if (request.method === 'PUT' && productMatch) {
    let id
    try {
      id = decodeURIComponent(productMatch[1])
    } catch {
      throw new HttpError(400, 'Product ID is invalid.')
    }
    sendJson(response, 200, updateProduct(id, await readJson(request)))
    return
  }

  if (request.method === 'GET' && pathname === '/api/pos/sales') {
    sendJson(response, 200, getRecentSales())
    return
  }

  if (request.method === 'GET' && pathname === '/api/pos/reports') {
    const { searchParams } = new URL(request.url, 'http://localhost')
    sendJson(response, 200, getReports(searchParams.get('period')))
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
