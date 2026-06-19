import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createCategory, createProduct, getCategories, getHealth, getProductById, getProducts } from './db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const distDir = path.join(rootDir, 'dist')
const port = process.env.PORT || 3000

const contentTypes = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml'
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': 'application/json'
  })
  response.end(JSON.stringify(payload))
}

function sendError(response, error) {
  console.error(error)
  sendJson(response, 500, {
    message: 'Database request failed. Check your MySQL connection and schema.'
  })
}

async function readJsonBody(request) {
  let body = ''

  for await (const chunk of request) {
    body += chunk
  }

  return body ? JSON.parse(body) : {}
}

function validateProduct(payload) {
  const requiredFields = ['name', 'category', 'price', 'rating', 'stock', 'image', 'badge', 'description']
  const missingField = requiredFields.find((field) => payload[field] === undefined || payload[field] === '')

  if (missingField) {
    return `${missingField} is required`
  }

  if (Number.isNaN(Number(payload.price)) || Number(payload.price) < 0) {
    return 'price must be a valid number'
  }

  if (Number.isNaN(Number(payload.rating)) || Number(payload.rating) < 0 || Number(payload.rating) > 5) {
    return 'rating must be between 0 and 5'
  }

  if (!Number.isInteger(Number(payload.stock)) || Number(payload.stock) < 0) {
    return 'stock must be a whole number'
  }

  return ''
}

function validateCategory(payload) {
  const requiredFields = ['id', 'label', 'description']
  const missingField = requiredFields.find((field) => payload[field] === undefined || payload[field] === '')

  if (missingField) {
    return `${missingField} is required`
  }

  if (!/^[a-z0-9-]+$/.test(payload.id)) {
    return 'id can only use lowercase letters, numbers, and hyphens'
  }

  return ''
}

async function serveStatic(request, response) {
  if (!existsSync(distDir)) {
    sendJson(response, 404, {
      message: 'Frontend build not found. Run npm run build, or use npm run dev for development.'
    })
    return
  }

  const requestUrl = new URL(request.url, `http://${request.headers.host}`)
  const safePath = requestUrl.pathname === '/' ? '/index.html' : requestUrl.pathname
  const filePath = path.normalize(path.join(distDir, safePath))

  if (!filePath.startsWith(distDir)) {
    sendJson(response, 403, { message: 'Forbidden' })
    return
  }

  try {
    const file = await readFile(filePath)
    const extension = path.extname(filePath)

    response.writeHead(200, {
      'Content-Type': contentTypes[extension] || 'application/octet-stream'
    })
    response.end(file)
  } catch {
    const indexFile = await readFile(path.join(distDir, 'index.html'))
    response.writeHead(200, { 'Content-Type': 'text/html' })
    response.end(indexFile)
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`)

  if (request.method === 'OPTIONS') {
    sendJson(response, 204, {})
    return
  }

  if (url.pathname === '/api/health') {
    try {
      await getHealth()
      sendJson(response, 200, { status: 'ok', service: 'market-lane-api', database: 'connected' })
    } catch (error) {
      sendError(response, error)
    }
    return
  }

  if (url.pathname === '/api/categories' && request.method === 'GET') {
    try {
      sendJson(response, 200, await getCategories())
    } catch (error) {
      sendError(response, error)
    }
    return
  }

  if (url.pathname === '/api/categories' && request.method === 'POST') {
    try {
      const payload = await readJsonBody(request)
      const validationError = validateCategory(payload)

      if (validationError) {
        sendJson(response, 400, { message: validationError })
        return
      }

      const category = await createCategory(payload)

      sendJson(response, 201, category)
    } catch (error) {
      sendError(response, error)
    }
    return
  }

  if (url.pathname === '/api/products' && request.method === 'GET') {
    try {
      sendJson(
        response,
        200,
        await getProducts({
          category: url.searchParams.get('category') || 'all',
          search: (url.searchParams.get('search') || '').trim()
        })
      )
    } catch (error) {
      sendError(response, error)
    }
    return
  }

  if (url.pathname === '/api/products' && request.method === 'POST') {
    try {
      const payload = await readJsonBody(request)
      const validationError = validateProduct(payload)

      if (validationError) {
        sendJson(response, 400, { message: validationError })
        return
      }

      const product = await createProduct({
        ...payload,
        price: Number(payload.price),
        rating: Number(payload.rating),
        stock: Number(payload.stock)
      })

      sendJson(response, 201, product)
    } catch (error) {
      sendError(response, error)
    }
    return
  }

  if (url.pathname.startsWith('/api/products/')) {
    const id = Number(url.pathname.split('/').pop())

    try {
      const product = await getProductById(id)

      if (!product) {
        sendJson(response, 404, { message: 'Product not found' })
        return
      }

      sendJson(response, 200, product)
    } catch (error) {
      sendError(response, error)
    }
    return
  }

  if (url.pathname.startsWith('/api')) {
    sendJson(response, 404, { message: 'Route not found' })
    return
  }

  await serveStatic(request, response)
})

server.listen(port, () => {
  console.log(`Market Lane API running at http://localhost:${port}`)
})
