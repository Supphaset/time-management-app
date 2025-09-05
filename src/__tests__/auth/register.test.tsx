import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import RegisterPage from '@/app/auth/register/page'

// Mock next/navigation
const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}))

// Mock fetch
const mockFetch = jest.fn()
global.fetch = mockFetch

describe('Register Page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockFetch.mockClear()
  })

  it('renders registration form with terminal theme', () => {
    render(<RegisterPage />)
    
    // Check for ASCII art content using partial text matching
    expect(screen.getByText(/NEW USER SETUP/)).toBeInTheDocument()
    expect(screen.getByText(/Registration/)).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Your Display Name')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('user@domain.com')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /register/i })).toBeInTheDocument()
  })

  it('shows success message and redirects on successful registration', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        message: 'User created successfully',
        user: {
          id: 'test-id',
          email: 'test@example.com',
          name: 'Test User',
        },
      }),
    })

    render(<RegisterPage />)
    
    const nameInput = screen.getByPlaceholderText('Your Display Name')
    const emailInput = screen.getByPlaceholderText('user@domain.com')
    const passwordInput = screen.getByPlaceholderText('••••••••')
    const registerButton = screen.getByRole('button', { name: /register/i })

    fireEvent.change(nameInput, { target: { value: 'Test User' } })
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
    fireEvent.change(passwordInput, { target: { value: 'password123' } })
    fireEvent.click(registerButton)

    await waitFor(() => {
      expect(screen.getByText(/Account created successfully!/)).toBeInTheDocument()
    })

    // Check that redirect happens after delay
    await waitFor(
      () => {
        expect(mockPush).toHaveBeenCalledWith('/auth/login')
      },
      { timeout: 3000 }
    )
  })

  it('shows error message for registration failure', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        error: 'User already exists with this email',
      }),
    })

    render(<RegisterPage />)
    
    const emailInput = screen.getByPlaceholderText('user@domain.com')
    const passwordInput = screen.getByPlaceholderText('••••••••')
    const registerButton = screen.getByRole('button', { name: /register/i })

    fireEvent.change(emailInput, { target: { value: 'existing@example.com' } })
    fireEvent.change(passwordInput, { target: { value: 'password123' } })
    fireEvent.click(registerButton)

    await waitFor(() => {
      expect(screen.getByText('ERROR: User already exists with this email')).toBeInTheDocument()
    })
  })

  it('displays loading state during registration', async () => {
    mockFetch.mockImplementationOnce(() => new Promise(() => {})) // Never resolves

    render(<RegisterPage />)
    
    const emailInput = screen.getByPlaceholderText('user@domain.com')
    const passwordInput = screen.getByPlaceholderText('••••••••')
    const registerButton = screen.getByRole('button', { name: /register/i })

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
    fireEvent.change(passwordInput, { target: { value: 'password123' } })
    fireEvent.click(registerButton)

    await waitFor(() => {
      expect(screen.getByText('CREATING ACCOUNT...')).toBeInTheDocument()
      expect(registerButton).toBeDisabled()
    })
  })

  it('auto-detects user timezone', () => {
    render(<RegisterPage />)
    
    // Should show the detected timezone (likely Asia/Bangkok in this environment)
    const timezoneInput = screen.getByDisplayValue(/Asia\/Bangkok|UTC/)
    expect(timezoneInput).toBeInTheDocument()
  })
})