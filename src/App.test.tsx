import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'

vi.mock('./config', async () => {
  const actual = await vi.importActual<typeof import('./config')>('./config')
  return {
    ...actual,
    CONTRACT_ADDRESS_CONFIGURED: false,
  }
})

describe('DAO Proposal Fact-Check Console', () => {
  it('renders the read-only sample preview without a wallet', async () => {
    render(<App />)

    expect(await screen.findByText('Proposal verified')).toBeInTheDocument()
    expect(screen.getByText('is_proposal_verified = true')).toBeInTheDocument()
    expect(screen.getByText('Read-only sample preview')).toBeInTheDocument()
    expect(screen.getByText('Deployment placeholder')).toBeInTheDocument()
    expect(screen.getByText('Claim 1')).toBeInTheDocument()
    expect(screen.getByText('Claim 2')).toBeInTheDocument()
    expect(screen.getByText('Claim 3')).toBeInTheDocument()
  })
})
