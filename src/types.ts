export interface ProposalForm {
  proposalId: string
  title: string
  proposalUrl: string
}

export interface ClaimForm {
  proposalId: string
  claimText: string
  evidenceUrl: string
}

export interface ClaimRecord {
  claimNo: number
  text: string
  evidenceUrl: string
  outcome: number
  outcomeName: string
  bit: number
}

export interface ProposalRecord {
  author: string
  proposalId: string
  title: string
  proposalUrl: string
  claimCount: number
  state: number
  verdict: number
  supportedMask: number
  contradictedMask: number
  insufficientMask: number
  supported: string[]
  contradicted: string[]
  insufficient: string[]
  consistency: string
  reasoning: string
  round: number
  claims: ClaimRecord[]
}

export type WriteAction = 'register' | 'addClaim' | 'verify' | 'withdraw'
export type TransactionPhase =
  | 'idle'
  | 'preparing'
  | 'signing'
  | 'submitted'
  | 'finalized'
  | 'error'

export interface TransactionState {
  phase: TransactionPhase
  action?: WriteAction
  hash?: string
  message?: string
}

export interface Notice {
  tone: 'success' | 'error' | 'info'
  message: string
}
