import { describe, expect, it } from 'vitest'
import { normalizeClaim, normalizeProposal } from './normalize'

describe('normalizeProposal', () => {
  it('maps a snake_case contract response and nested claims', () => {
    const proposal = normalizeProposal({
      author: '0xabc',
      proposal_id: 'prop-001',
      title: 'Fund OpenGov Data Index',
      proposal_url: 'https://dao.example.org/prop-001',
      claim_count: 2,
      state: 1,
      verdict: 2,
      supported_mask: 1,
      contradicted_mask: 2,
      insufficient_mask: 0,
      supported: ['claim_1'],
      contradicted: ['claim_2'],
      insufficient: [],
      consistency: 'consistent',
      reasoning: 'One claim is contradicted.',
      round: 1,
      claims: [
        {
          claim_no: 1,
          text: 'Claim one',
          evidence_url: 'https://evidence.example.org/1',
          outcome: 1,
          outcome_name: 'supported',
          bit: 1,
        },
        {
          claim_no: 2,
          text: 'Claim two',
          evidence_url: 'https://evidence.example.org/2',
          outcome: 2,
          outcome_name: 'contradicted',
          bit: 2,
        },
      ],
    })

    expect(proposal).not.toBeNull()
    expect(proposal?.proposalId).toBe('prop-001')
    expect(proposal?.contradictedMask).toBe(2)
    expect(proposal?.claims).toHaveLength(2)
    expect(proposal?.claims[1]).toMatchObject({
      claimNo: 2,
      outcome: 2,
      outcomeName: 'contradicted',
      bit: 2,
    })
  })

  it('reads Map-based responses from genlayer-js', () => {
    const proposal = normalizeProposal(
      new Map<string, unknown>([
        ['proposal_id', 'prop-map'],
        ['title', 'Map proposal'],
        ['claim_count', 1],
        ['claims', [new Map<string, unknown>([
          ['claim_no', 1],
          ['text', 'Map claim'],
          ['evidence_url', 'https://evidence.example.org/map'],
          ['outcome', 3],
          ['outcome_name', 'insufficient'],
          ['bit', 1],
        ])]],
      ]),
    )

    expect(proposal?.proposalId).toBe('prop-map')
    expect(proposal?.claims[0].outcome).toBe(3)
  })

  it('returns null for empty or malformed values', () => {
    expect(normalizeProposal({})).toBeNull()
    expect(normalizeProposal(null)).toBeNull()
    expect(normalizeClaim({})).toBeNull()
  })
})
