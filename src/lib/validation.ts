import { CLAIM_TEXT_MAX } from '../config'
import type { ClaimForm, ProposalForm } from '../types'

export type ProposalErrors = Partial<Record<keyof ProposalForm, string>>
export type ClaimErrors = Partial<Record<keyof ClaimForm, string>>

function idError(value: string, label: string): string | undefined {
  const id = value.trim()
  if (id.length < 3 || id.length > 64) {
    return `${label} must be 3-64 characters.`
  }
  return undefined
}

function httpsUrlError(value: string, label: string): string | undefined {
  const url = value.trim()
  if (!url.startsWith('https://')) {
    return `Use a public HTTPS ${label} URL.`
  }
  if (url.length > 400) {
    return `${label} URL must be 400 characters or fewer.`
  }
  const rest = url.slice(8)
  if (!rest || rest.startsWith('/') || /\s/.test(url)) {
    return `Enter a valid public HTTPS ${label} URL.`
  }
  const authority = rest.split('/', 1)[0]
  const host = authority.split(':', 1)[0]
  if (
    !host ||
    host.startsWith('.') ||
    host.endsWith('.') ||
    host.startsWith('?') ||
    host.startsWith('#')
  ) {
    return `Enter a valid public HTTPS ${label} URL.`
  }
  return undefined
}

function claimTextError(value: string): string | undefined {
  const text = value.trim()
  if (text.length < 3 || text.length > CLAIM_TEXT_MAX) {
    return `Claim must be 3-${CLAIM_TEXT_MAX} characters.`
  }
  return undefined
}

export function validateProposal(form: ProposalForm): ProposalErrors {
  const errors: ProposalErrors = {}
  const proposalId = idError(form.proposalId, 'Proposal ID')
  if (proposalId) errors.proposalId = proposalId
  const title = form.title.trim()
  if (title.length < 2 || title.length > 160) {
    errors.title = 'Title must be 2-160 characters.'
  }
  const proposalUrl = httpsUrlError(form.proposalUrl, 'proposal')
  if (proposalUrl) errors.proposalUrl = proposalUrl
  return errors
}

export function validateClaim(form: ClaimForm): ClaimErrors {
  const errors: ClaimErrors = {}
  const proposalId = idError(form.proposalId, 'Proposal ID')
  if (proposalId) errors.proposalId = proposalId
  const claimText = claimTextError(form.claimText)
  if (claimText) errors.claimText = claimText
  const evidenceUrl = httpsUrlError(form.evidenceUrl, 'evidence')
  if (evidenceUrl) errors.evidenceUrl = evidenceUrl
  return errors
}

export function validateProposalId(value: string): string | undefined {
  return idError(value, 'Proposal ID')
}

export function validateClaimText(value: string): string | undefined {
  return claimTextError(value)
}

export function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0
}
