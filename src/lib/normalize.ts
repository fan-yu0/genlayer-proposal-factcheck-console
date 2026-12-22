import type { ClaimRecord, ProposalRecord } from '../types'

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value instanceof Map) return Object.fromEntries(value.entries())
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return null
}

function numberValue(value: unknown): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => String(item))
}

export function normalizeClaim(raw: unknown): ClaimRecord | null {
  const record = asRecord(raw)
  const claimNo = numberValue(record?.claim_no ?? record?.claimNo)
  if (!record || claimNo < 1) return null
  return {
    claimNo,
    text: String(record.text ?? ''),
    evidenceUrl: String(record.evidence_url ?? record.evidenceUrl ?? ''),
    outcome: numberValue(record.outcome),
    outcomeName: String(record.outcome_name ?? record.outcomeName ?? ''),
    bit: numberValue(record.bit),
  }
}

export function normalizeProposal(raw: unknown): ProposalRecord | null {
  const record = asRecord(raw)
  const proposalId = String(
    record?.proposal_id ?? record?.proposalId ?? '',
  )
  if (!record || !proposalId) return null

  const claimsRaw = record.claims
  const claims: ClaimRecord[] = []
  if (Array.isArray(claimsRaw)) {
    for (const item of claimsRaw) {
      const claim = normalizeClaim(item)
      if (claim) claims.push(claim)
    }
  } else if (claimsRaw instanceof Map) {
    for (const item of claimsRaw.values()) {
      const claim = normalizeClaim(item)
      if (claim) claims.push(claim)
    }
  }

  return {
    author: String(record.author ?? ''),
    proposalId,
    title: String(record.title ?? ''),
    proposalUrl: String(record.proposal_url ?? record.proposalUrl ?? ''),
    claimCount: numberValue(record.claim_count ?? record.claimCount),
    state: numberValue(record.state),
    verdict: numberValue(record.verdict),
    supportedMask: numberValue(
      record.supported_mask ?? record.supportedMask,
    ),
    contradictedMask: numberValue(
      record.contradicted_mask ?? record.contradictedMask,
    ),
    insufficientMask: numberValue(
      record.insufficient_mask ?? record.insufficientMask,
    ),
    supported: stringList(record.supported),
    contradicted: stringList(record.contradicted),
    insufficient: stringList(record.insufficient),
    consistency: String(record.consistency ?? ''),
    reasoning: String(record.reasoning ?? ''),
    round: numberValue(record.round),
    claims,
  }
}
