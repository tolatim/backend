import mysql from 'mysql2/promise'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const envPath = path.join(__dirname, '.env')

if (existsSync(envPath)) {
  const envFile = readFileSync(envPath, 'utf8')

  for (const line of envFile.split(/\r?\n/)) {
    const trimmed = line.trim()

    if (!trimmed || trimmed.startsWith('#')) {
      continue
    }

    const separatorIndex = trimmed.indexOf('=')

    if (separatorIndex === -1) {
      continue
    }

    const key = trimmed.slice(0, separatorIndex).trim()
    const value = trimmed.slice(separatorIndex + 1).trim()

    if (!process.env[key]) {
      process.env[key] = value
    }
  }
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'market_lane',
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: true
})

function mapProduct(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: Number(row.price),
    rating: Number(row.rating),
    stock: row.stock,
    image: row.image,
    badge: row.badge,
    description: row.description
  }
}

function mapCategory(row) {
  return {
    id: row.id,
    label: row.label,
    description: row.description
  }
}

export async function getHealth() {
  const [rows] = await pool.query('SELECT 1 AS ok')
  return rows[0]
}

export async function getCategories() {
  const [rows] = await pool.query(`
    SELECT id, label, description
    FROM categories
    ORDER BY sort_order, label
  `)

  return [{ id: 'all', label: 'All Products', description: 'Everything in the store' }, ...rows]
}

export async function createCategory(category) {
  const [sortRows] = await pool.query('SELECT COALESCE(MAX(sort_order), 0) + 1 AS nextSortOrder FROM categories')

  await pool.execute(
    `
      INSERT INTO categories
        (id, label, description, sort_order)
      VALUES
        (:id, :label, :description, :sortOrder)
    `,
    {
      id: category.id,
      label: category.label,
      description: category.description,
      sortOrder: sortRows[0].nextSortOrder
    }
  )

  const [rows] = await pool.execute(
    `
      SELECT id, label, description
      FROM categories
      WHERE id = :id
      LIMIT 1
    `,
    { id: category.id }
  )

  return mapCategory(rows[0])
}

export async function getProducts({ category = 'all', search = '' } = {}) {
  const values = {}
  const conditions = []

  if (category !== 'all') {
    conditions.push('products.category_id = :category')
    values.category = category
  }

  if (search) {
    conditions.push(`(
      products.name LIKE :search OR
      products.description LIKE :search OR
      categories.label LIKE :search
    )`)
    values.search = `%${search}%`
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const [rows] = await pool.execute(
    `
      SELECT
        products.id,
        products.name,
        products.category_id AS category,
        products.price,
        products.rating,
        products.stock,
        products.image,
        products.badge,
        products.description
      FROM products
      JOIN categories ON categories.id = products.category_id
      ${whereClause}
      ORDER BY products.id
    `,
    values
  )

  return rows.map(mapProduct)
}

export async function getProductById(id) {
  const [rows] = await pool.execute(
    `
      SELECT
        products.id,
        products.name,
        products.category_id AS category,
        products.price,
        products.rating,
        products.stock,
        products.image,
        products.badge,
        products.description
      FROM products
      JOIN categories ON categories.id = products.category_id
      WHERE products.id = :id
      LIMIT 1
    `,
    { id }
  )

  return rows[0] ? mapProduct(rows[0]) : null
}

export async function createProduct(product) {
  const [result] = await pool.execute(
    `
      INSERT INTO products
        (name, category_id, price, rating, stock, image, badge, description)
      VALUES
        (:name, :category, :price, :rating, :stock, :image, :badge, :description)
    `,
    {
      name: product.name,
      category: product.category,
      price: product.price,
      rating: product.rating,
      stock: product.stock,
      image: product.image,
      badge: product.badge,
      description: product.description
    }
  )

  return getProductById(result.insertId)
}
