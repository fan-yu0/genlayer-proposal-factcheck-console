import { describe, expect, it } from 'vitest'
import { NEW_CLAIM, NEW_PROPOSAL } from '../config'
import {
  hasErrors,
  validateClaim,
  validateClaimText,
  validateProposal,
  validateProposalId,
} from './validation'

describe('proposal fact-check form validation', () => {
  it('accepts contract-compatible proposal inputs', () => {
    expect(validateProposal(NEW_PROPOSAL)).toEqual({})
  })

  it('enforces proposal ID, title, and HTTPS URL constraints', () => {
    const errors = validateProposal({
      proposalId: 'x',
      title: '',
      proposalUrl: 'http://dao.example.org/proposal',
    })
    expect(Object.keys(errors)).toEqual([
      'proposalId',
      'title',
      'proposalUrl',
    ])
    expect(errors.proposalUrl).toBe('Use a public HTTPS proposal URL.')
  })

  it('rejects malformed HTTPS proposal URLs', () => {
    const errors = validateProposal({
      proposalId: 'prop-001',
      title: 'Valid title',
      proposalUrl: 'https://',
    })
    expect(errors.proposalUrl).toBe(
      'Enter a valid public HTTPS proposal URL.',
    )
  })

  it('accepts a complete claim with public evidence', () => {
    expect(hasErrors(validateClaim(NEW_CLAIM))).toBe(false)
  })

  it('rejects empty, too-long, and invalid-evidence claims', () => {
    const errors = validateClaim({
      proposalId: '',
      claimText: '  ',
      evidenceUrl: 'http://evidence.example.org/claim',
    })
    expect(errors).toMatchObject({
      proposalId: 'Proposal ID must be 3-64 characters.',
      claimText: 'Claim must be 3-280 characters.',
      evidenceUrl: 'Use a public HTTPS evidence URL.',
    })
    expect(validateClaimText('x'.repeat(281))).toBe(
      'Claim must be 3-280 characters.',
    )
  })

  it('validates the public read ID separately', () => {
    expect(validateProposalId('prop-001')).toBeUndefined()
    expect(validateProposalId('x')).toBeDefined()
  })
})
