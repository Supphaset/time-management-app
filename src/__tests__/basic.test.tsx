import { render, screen } from '@testing-library/react'
import Home from '@/app/page'

// Mock next/image
jest.mock('next/image', () => ({
  __esModule: true,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  default: (props: any) => {
    // eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element
    return <img {...props} />
  },
}))

describe('Home Page', () => {
  it('renders the terminal interface', () => {
    render(<Home />)
    
    // Check that the main terminal interface is rendered
    expect(screen.getByText(/TIME MANAGEMENT SYSTEM/)).toBeInTheDocument()
    expect(screen.getByText(/AI-Powered Time Management/)).toBeInTheDocument()
    
    // Check for terminal command prompts
    expect(screen.getByText(/user@timemanager:~\$/)).toBeInTheDocument()
    
    // Check for system status information
    expect(screen.getByText(/SYSTEM STATUS/)).toBeInTheDocument()
    expect(screen.getByText(/Next.js/)).toBeInTheDocument()
  })

  it('displays terminal theme elements', () => {
    render(<Home />)
    
    // Check for terminal window controls (colored circles)
    const terminalElements = screen.getByText(/user@timemanager:~\$/)
    expect(terminalElements).toBeInTheDocument()
    
    // Check for sprint progress information
    expect(screen.getByText(/SPRINT PROGRESS/)).toBeInTheDocument()
    expect(screen.getByText(/Environment Setup/)).toBeInTheDocument()
  })

  it('shows available commands help section', () => {
    render(<Home />)
    
    // Check for help command section
    expect(screen.getByText(/Available commands/)).toBeInTheDocument()
    expect(screen.getByText(/schedule/)).toBeInTheDocument()
    expect(screen.getByText(/analyze/)).toBeInTheDocument()
  })
})