import { describe, expect, it } from 'vitest'
import { SAMPLE_PROPOSAL_PREVIEW } from '../config'
import {
  claimBit,
  claimOutcome,
  countMaskBits,
  formatMask,
  isVerifiedGateOpen,
  outcomeMeta,
} from './masks'

describe('claim masks', () => {
  it('maps claims to bits 1 through 16', () => {
    expect([1, 2, 3, 4, 5].map(claimBit)).toEqual([1, 2, 4, 8, 16])
    expect(claimBit(0)).toBe(0)
    expect(claimBit(6)).toBe(0)
  })

  it('formats mask labels within the active claim count', () => {
    expect(formatMask(7, 3)).toBe('Claim 1, Claim 2, Claim 3')
    expect(formatMask(5, 3)).toBe('Claim 1, Claim 3')
    expect(formatMask(0, 3)).toBe('None')
  })

  it('counts active mask bits', () => {
    expect(countMaskBits(31)).toBe(5)
    expect(countMaskBits(5)).toBe(2)
    expect(countMaskBits(0)).toBe(0)
  })

  it('derives claim outcomes with contradiction precedence', () => {
    expect(claimOutcome(1, 3, 1, 0)).toBe(2)
    expect(claimOutcome(2, 1, 0, 2)).toBe(3)
    expect(claimOutcome(1, 3, 0, 0)).toBe(1)
    expect(claimOutcome(3, 3, 0, 0)).toBe(3)
    expect(outcomeMeta(2).label).toBe('Contradicted')
  })

  it('opens the live gate only for fully supported verified proposals', () => {
    expect(isVerifiedGateOpen(SAMPLE_PROPOSAL_PREVIEW)).toBe(true)
    expect(
      isVerifiedGateOpen({
        ...SAMPLE_PROPOSAL_PREVIEW,
        state: 2,
      }),
    ).toBe(false)
    expect(
      isVerifiedGateOpen({
        ...SAMPLE_PROPOSAL_PREVIEW,
        contradictedMask: 1,
      }),
    ).toBe(false)
    expect(
      isVerifiedGateOpen({
        ...SAMPLE_PROPOSAL_PREVIEW,
        supportedMask: 3,
      }),
    ).toBe(false)
  })
})
