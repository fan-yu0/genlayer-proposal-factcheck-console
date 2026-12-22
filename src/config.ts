import type { ClaimForm, ProposalForm, ProposalRecord } from './types'

export const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000'

// Deployment placeholder: root replaces VITE_CONTRACT_ADDRESS after deployment.
export const CONTRACT_ADDRESS =
  import.meta.env.VITE_CONTRACT_ADDRESS ||
  '0x3A054DD34fE38FBfa27fc2ff0D5D2cA56fBB512E'
export const CONTRACT_ADDRESS_CONFIGURED =
  CONTRACT_ADDRESS.trim() !== '' &&
  CONTRACT_ADDRESS.trim().toLowerCase() !== ZERO_ADDRESS
export const GENLAYER_RPC_URL =
  import.meta.env.VITE_GENLAYER_RPC_URL || 'https://studio.genlayer.com/api'
export const EXPLORER_URL = 'https://explorer-studio.genlayer.com'
export const CONTRACT_URL = EXPLORER_URL + '/address/' + CONTRACT_ADDRESS

// Publication placeholder: root replaces VITE_SOURCE_URL with the published repo.
export const SOURCE_URL =
  import.meta.env.VITE_SOURCE_URL ||
  'https://github.com/Fan-Yu0/genlayer-proposal-factcheck-console'
export const CONTRACT_SOURCE_URL =
  SOURCE_URL + '/blob/main/contracts/proposal_factcheck_console.py'

const RAW_SOURCE_BASE = SOURCE_URL.replace(
  'https://github.com/',
  'https://raw.githubusercontent.com/',
)

export const SAMPLE_PROPOSAL_ID = 'prop-sample-002'
export const SAMPLE_PROPOSAL_URL =
  import.meta.env.VITE_SAMPLE_PROPOSAL_URL ||
  RAW_SOURCE_BASE + '/main/examples/proposal.md'
export const SAMPLE_EVIDENCE_URLS = [
  import.meta.env.VITE_SAMPLE_EVIDENCE_1_URL ||
    RAW_SOURCE_BASE + '/main/examples/evidence-1.md',
  import.meta.env.VITE_SAMPLE_EVIDENCE_2_URL ||
    RAW_SOURCE_BASE + '/main/examples/evidence-2.md',
  import.meta.env.VITE_SAMPLE_EVIDENCE_3_URL ||
    RAW_SOURCE_BASE + '/main/examples/evidence-3.md',
]

export const MAX_CLAIMS = 5
export const CLAIM_TEXT_MAX = 280
export const POLICY_VERSION = 'proposal-factcheck-v1'

export const SAMPLE_CLAIMS = [
  {
    text: 'The team published an open-source repository and a live public dashboard for the index in Q4 2026.',
    evidenceUrl: SAMPLE_EVIDENCE_URLS[0],
  },
  {
    text: 'An independent security review was completed and published before mainnet data was connected.',
    evidenceUrl: SAMPLE_EVIDENCE_URLS[1],
  },
  {
    text: 'A Q4 2026 transparency report lists the treasury address and actual spend breakdown.',
    evidenceUrl: SAMPLE_EVIDENCE_URLS[2],
  },
] as const

export const NEW_PROPOSAL: ProposalForm = {
  proposalId: 'prop-2027-002',
  title: 'Renew OpenGov Data Index for Q1 2027',
  proposalUrl: SAMPLE_PROPOSAL_URL,
}

export const NEW_CLAIM: ClaimForm = {
  proposalId: NEW_PROPOSAL.proposalId,
  claimText: SAMPLE_CLAIMS[0].text,
  evidenceUrl: SAMPLE_CLAIMS[0].evidenceUrl,
}

export const SAMPLE_CLAIM: ClaimForm = {
  proposalId: SAMPLE_PROPOSAL_ID,
  claimText: SAMPLE_CLAIMS[0].text,
  evidenceUrl: SAMPLE_CLAIMS[0].evidenceUrl,
}

export const SAMPLE_PROPOSAL_PREVIEW: ProposalRecord = {
  author: '0x000000000000000000000000000000000000dA0',
  proposalId: SAMPLE_PROPOSAL_ID,
  title: 'Renew OpenGov Data Index for Q1 2027',
  proposalUrl: SAMPLE_PROPOSAL_URL,
  claimCount: 3,
  state: 1,
  verdict: 1,
  supportedMask: 7,
  contradictedMask: 0,
  insufficientMask: 0,
  supported: ['claim_1', 'claim_2', 'claim_3'],
  contradicted: [],
  insufficient: [],
  consistency: 'consistent',
  reasoning:
    'All three claims are substantiated by the linked repository, independent audit, and quarterly treasury report.',
  round: 1,
  claims: [
    {
      claimNo: 1,
      text: SAMPLE_CLAIMS[0].text,
      evidenceUrl: SAMPLE_CLAIMS[0].evidenceUrl,
      outcome: 1,
      outcomeName: 'supported',
      bit: 1,
    },
    {
      claimNo: 2,
      text: SAMPLE_CLAIMS[1].text,
      evidenceUrl: SAMPLE_CLAIMS[1].evidenceUrl,
      outcome: 1,
      outcomeName: 'supported',
      bit: 2,
    },
    {
      claimNo: 3,
      text: SAMPLE_CLAIMS[2].text,
      evidenceUrl: SAMPLE_CLAIMS[2].evidenceUrl,
      outcome: 1,
      outcomeName: 'supported',
      bit: 4,
    },
  ],
}

export const VERDICT_META = {
  0: {
    label: 'Awaiting verification',
    shortLabel: 'Draft',
    tone: 'neutral',
    description:
      'The proposal and its claims are registered and ready for validator review.',
  },
  1: {
    label: 'Proposal verified',
    shortLabel: 'Verified',
    tone: 'clear',
    description: 'Every registered claim is supported by the linked evidence.',
  },
  2: {
    label: 'Proposal disputed',
    shortLabel: 'Disputed',
    tone: 'blocked',
    description:
      'At least one claim is contradicted by its linked evidence source.',
  },
  3: {
    label: 'Insufficient evidence',
    shortLabel: 'Insufficient',
    tone: 'review',
    description:
      'No claim is contradicted, but one or more claims lack sufficient evidence.',
  },
  4: {
    label: 'Review required',
    shortLabel: 'Review',
    tone: 'review',
    description:
      'Sources are unreadable or conflicting, so the contract fails closed.',
  },
} as const

export const WITHDRAWN_META = {
  label: 'Proposal withdrawn',
  shortLabel: 'Withdrawn',
  tone: 'blocked',
  description:
    'The author withdrew this proposal. The live verification gate is closed.',
} as const

export const CLAIM_OUTCOME_META = {
  0: { label: 'Unresolved', tone: 'neutral' },
  1: { label: 'Supported', tone: 'clear' },
  2: { label: 'Contradicted', tone: 'blocked' },
  3: { label: 'Insufficient', tone: 'review' },
} as const

export function verdictMeta(verdict: number, state: number) {
  if (state === 2) return WITHDRAWN_META
  return VERDICT_META[verdict as keyof typeof VERDICT_META] || VERDICT_META[0]
}
