import { NextRequest } from 'next/server'
import { POST } from '@/app/api/auth/register/route'

// Mock the database
jest.mock('@/lib/db', () => ({
  db: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  },
}))

// Mock bcrypt
jest.mock('bcrypt', () => ({
  hash: jest.fn(),
}))

import { db } from '@/lib/db'
import bcrypt from 'bcrypt'

const mockDb = db as jest.Mocked<typeof db>
const mockBcrypt = bcrypt as jest.Mocked<typeof bcrypt>

describe('/api/auth/register', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('creates a new user successfully', async () => {
    const requestBody = {
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User',
      timezone: 'UTC',
    }

    mockDb.user.findUnique.mockResolvedValue(null) // User doesn't exist
    mockBcrypt.hash.mockResolvedValue('hashed_password' as never)
    mockDb.user.create.mockResolvedValue({
      id: 'test-id',
      email: 'test@example.com',
      name: 'Test User',
      password: 'hashed_password',
      timezone: 'UTC',
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    const request = new NextRequest('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(data.message).toBe('User created successfully')
    expect(data.user.email).toBe('test@example.com')
    expect(data.user.password).toBeUndefined() // Password should be excluded
  })

  it('returns error when user already exists', async () => {
    const requestBody = {
      email: 'existing@example.com',
      password: 'password123',
    }

    mockDb.user.findUnique.mockResolvedValue({
      id: 'existing-id',
      email: 'existing@example.com',
      name: 'Existing User',
      password: 'hashed_password',
      timezone: 'UTC',
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    const request = new NextRequest('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBe('User already exists with this email')
  })

  it('validates required fields', async () => {
    const requestBody = {
      email: 'invalid-email',
      password: 'short', // Too short
    }

    const request = new NextRequest('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBe('Invalid input data')
    expect(data.details).toBeDefined()
  })

  it('handles database errors gracefully', async () => {
    const requestBody = {
      email: 'test@example.com',
      password: 'password123',
    }

    mockDb.user.findUnique.mockRejectedValue(new Error('Database error'))

    const request = new NextRequest('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(500)
    expect(data.error).toBe('Internal server error')
  })
})