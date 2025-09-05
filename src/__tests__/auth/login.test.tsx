import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { signIn } from 'next-auth/react'
import LoginPage from '@/app/auth/login/page'

// Mock next-auth/react
jest.mock('next-auth/react')
const mockSignIn = signIn as jest.MockedFunction<typeof signIn>

// Mock next/navigation
const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}))

describe('Login Page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders login form with terminal theme', () => {
    render(<LoginPage />)
    
    // Check for ASCII art content using partial text matching
    expect(screen.getByText(/USER LOGIN/)).toBeInTheDocument()
    expect(screen.getByText(/Authentication/)).toBeInTheDocument()
    expect(screen.getByPlaceholderText('user@domain.com')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /login/i })).toBeInTheDocument()
  })

  it('shows error message for invalid credentials', async () => {
    mockSignIn.mockResolvedValueOnce({
      error: 'CredentialsSignin',
      status: 401,
      ok: false,
      url: null,
    })

    render(<LoginPage />)
    
    const emailInput = screen.getByPlaceholderText('user@domain.com')
    const passwordInput = screen.getByPlaceholderText('••••••••')
    const loginButton = screen.getByRole('button', { name: /login/i })

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
    fireEvent.change(passwordInput, { target: { value: 'wrongpassword' } })
    fireEvent.click(loginButton)

    await waitFor(() => {
      expect(screen.getByText('ERROR: Invalid credentials')).toBeInTheDocument()
    })
  })

  it('redirects to dashboard on successful login', async () => {
    mockSignIn.mockResolvedValueOnce({
      error: null,
      status: 200,
      ok: true,
      url: null,
    })

    render(<LoginPage />)
    
    const emailInput = screen.getByPlaceholderText('user@domain.com')
    const passwordInput = screen.getByPlaceholderText('••••••••')
    const loginButton = screen.getByRole('button', { name: /login/i })

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
    fireEvent.change(passwordInput, { target: { value: 'correctpassword' } })
    fireEvent.click(loginButton)

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/dashboard')
    })
  })

  it('displays loading state during authentication', async () => {
    mockSignIn.mockImplementationOnce(() => new Promise(() => {})) // Never resolves

    render(<LoginPage />)
    
    const emailInput = screen.getByPlaceholderText('user@domain.com')
    const passwordInput = screen.getByPlaceholderText('••••••••')
    const loginButton = screen.getByRole('button', { name: /login/i })

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
    fireEvent.change(passwordInput, { target: { value: 'password123' } })
    fireEvent.click(loginButton)

    await waitFor(() => {
      expect(screen.getByText('AUTHENTICATING...')).toBeInTheDocument()
      expect(loginButton).toBeDisabled()
    })
  })
})