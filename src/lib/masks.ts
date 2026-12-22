import { CLAIM_OUTCOME_META, MAX_CLAIMS } from '../config'
import type { ProposalRecord } from '../types'

export function claimBit(claimNo: number): number {
  if (claimNo < 1 || claimNo > MAX_CLAIMS) return 0
  return 1 << (claimNo - 1)
}

export function countMaskBits(mask: number): number {
  let count = 0
  for (let bit = 1; bit <= MAX_CLAIMS; bit += 1) {
    if (mask & (1 << (bit - 1))) count += 1
  }
  return count
}

export function formatMask(
  mask: number,
  claimCount: number = MAX_CLAIMS,
): string {
  const labels: string[] = []
  const limit = Math.min(Math.max(claimCount, 0), MAX_CLAIMS)
  for (let claimNo = 1; claimNo <= limit; claimNo += 1) {
    if (mask & (1 << (claimNo - 1))) labels.push(`Claim ${claimNo}`)
  }
  return labels.length > 0 ? labels.join(', ') : 'None'
}

export function claimOutcome(
  claimNo: number,
  supportedMask: number,
  contradictedMask: number,
  insufficientMask: number,
): number {
  const bit = claimBit(claimNo)
  if (!bit) return 0
  if (contradictedMask & bit) return 2
  if (insufficientMask & bit) return 3
  if (supportedMask & bit) return 1
  return 3
}

export function outcomeMeta(outcome: number) {
  return (
    CLAIM_OUTCOME_META[outcome as keyof typeof CLAIM_OUTCOME_META] ||
    CLAIM_OUTCOME_META[0]
  )
}

export function isVerifiedGateOpen(proposal: ProposalRecord): boolean {
  if (proposal.state !== 1 || proposal.verdict !== 1) return false
  if (proposal.claimCount < 1) return false
  const allMask = (1 << proposal.claimCount) - 1
  return (
    proposal.supportedMask === allMask &&
    proposal.contradictedMask === 0 &&
    proposal.insufficientMask === 0
  )
}
