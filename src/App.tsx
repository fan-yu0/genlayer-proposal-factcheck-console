import {
  BookOpenCheck,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  GitBranch,
  Info,
  ShieldCheck,
  WalletCards,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { ClaimPanel } from './components/ClaimPanel'
import { Header } from './components/Header'
import { ProposalPanel } from './components/ProposalPanel'
import { ResultPanel } from './components/ResultPanel'
import { TransactionBanner } from './components/TransactionBanner'
import { VerifyPanel } from './components/VerifyPanel'
import {
  CONTRACT_ADDRESS_CONFIGURED,
  CONTRACT_SOURCE_URL,
  CONTRACT_URL,
  NEW_CLAIM,
  NEW_PROPOSAL,
  POLICY_VERSION,
  SAMPLE_CLAIM,
  SAMPLE_EVIDENCE_URLS,
  SAMPLE_PROPOSAL_ID,
  SAMPLE_PROPOSAL_PREVIEW,
  SAMPLE_PROPOSAL_URL,
  SOURCE_URL,
} from './config'
import { useWallet } from './hooks/useWallet'
import {
  addClaim,
  readProposal,
  readVerified,
  registerProposal,
  verifyProposal,
  withdrawProposal,
} from './lib/contract'
import { isVerifiedGateOpen } from './lib/masks'
import {
  hasErrors,
  validateClaim,
  validateProposal,
  validateProposalId,
  type ClaimErrors,
  type ProposalErrors,
} from './lib/validation'
import type {
  ClaimForm,
  Notice,
  ProposalForm,
  ProposalRecord,
  TransactionState,
} from './types'
import './App.css'

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback
}

function App() {
  const wallet = useWallet()
  const [proposalForm, setProposalForm] =
    useState<ProposalForm>(NEW_PROPOSAL)
  const [proposalErrors, setProposalErrors] = useState<ProposalErrors>({})
  const [claimForm, setClaimForm] = useState<ClaimForm>(NEW_CLAIM)
  const [claimErrors, setClaimErrors] = useState<ClaimErrors>({})
  const [inspectId, setInspectId] = useState(SAMPLE_PROPOSAL_ID)
  const [inspectError, setInspectError] = useState<string>()
  const [proposal, setProposal] = useState<ProposalRecord | null>(null)
  const [verified, setVerified] = useState(false)
  const [reading, setReading] = useState(true)
  const [previewMode, setPreviewMode] = useState(
    !CONTRACT_ADDRESS_CONFIGURED,
  )
  const [transaction, setTransaction] = useState<TransactionState>({
    phase: 'idle',
  })
  const [notice, setNotice] = useState<Notice | null>(null)
  const busy = ['preparing', 'signing', 'submitted'].includes(
    transaction.phase,
  )

  const loadProposal = useCallback(
    async (proposalId: string, announce = true) => {
      const error = validateProposalId(proposalId)
      if (error) {
        setInspectError(error)
        return
      }
      setInspectError(undefined)
      setReading(true)
      if (announce) setNotice(null)
      try {
        if (!CONTRACT_ADDRESS_CONFIGURED) {
          if (
            proposalId.trim().toLowerCase() === SAMPLE_PROPOSAL_ID
          ) {
            setProposal(SAMPLE_PROPOSAL_PREVIEW)
            setVerified(isVerifiedGateOpen(SAMPLE_PROPOSAL_PREVIEW))
            setPreviewMode(true)
            if (announce) {
              setNotice({
                tone: 'info',
                message:
                  'Showing the built-in read-only sample preview. Configure VITE_CONTRACT_ADDRESS for live StudioNet reads.',
              })
            }
          } else {
            setProposal(null)
            setVerified(false)
            setPreviewMode(false)
            if (announce) {
              setNotice({
                tone: 'info',
                message:
                  'Contract address is a deployment placeholder. Only the built-in sample preview is available.',
              })
            }
          }
          return
        }

        setPreviewMode(false)
        const nextProposal = await readProposal(proposalId)
        setProposal(nextProposal)
        if (!nextProposal) {
          setVerified(false)
          if (announce) {
            setNotice({
              tone: 'info',
              message: 'No proposal with this ID was found.',
            })
          }
          return
        }
        setVerified(await readVerified(proposalId))
      } catch (cause) {
        setNotice({
          tone: 'error',
          message: errorMessage(cause, 'Could not read the contract.'),
        })
      } finally {
        setReading(false)
      }
    },
    [],
  )

  useEffect(() => {
    const timer = setTimeout(
      () => void loadProposal(SAMPLE_PROPOSAL_ID, false),
      0,
    )
    return () => clearTimeout(timer)
  }, [loadProposal])

  function updateProposal(field: keyof ProposalForm, value: string) {
    setProposalForm((current) => ({ ...current, [field]: value }))
    setProposalErrors((current) => ({ ...current, [field]: undefined }))
  }

  function updateClaim(field: keyof ClaimForm, value: string) {
    setClaimForm((current) => ({ ...current, [field]: value }))
    setClaimErrors((current) => ({ ...current, [field]: undefined }))
  }

  function phaseHandler(action: TransactionState['action']) {
    return (
      phase: TransactionState['phase'],
      message: string,
      hash?: string,
    ) => {
      setTransaction({ phase, action, message, hash })
    }
  }

  function requireWallet(): boolean {
    if (wallet.address) return true
    setNotice({
      tone: 'error',
      message: 'Connect a wallet before submitting a transaction.',
    })
    return false
  }

  async function handleRegister() {
    const errors = validateProposal(proposalForm)
    setProposalErrors(errors)
    if (hasErrors(errors) || !requireWallet()) return
    setNotice(null)
    try {
      await registerProposal(
        wallet.address!,
        proposalForm,
        phaseHandler('register'),
      )
      const proposalId = proposalForm.proposalId.trim().toLowerCase()
      setClaimForm((current) => ({ ...current, proposalId }))
      setInspectId(proposalId)
      setNotice({
        tone: 'success',
        message:
          'Proposal registered. Add up to five factual claims with public evidence.',
      })
      await loadProposal(proposalId, false)
    } catch (cause) {
      setTransaction({
        phase: 'error',
        action: 'register',
        message: errorMessage(cause, 'Proposal registration failed.'),
      })
    }
  }

  async function handleAddClaim() {
    const errors = validateClaim(claimForm)
    setClaimErrors(errors)
    if (hasErrors(errors) || !requireWallet()) return
    setNotice(null)
    const proposalId = claimForm.proposalId.trim().toLowerCase()
    try {
      await addClaim(wallet.address!, claimForm, phaseHandler('addClaim'))
      setClaimForm((current) => ({
        ...current,
        proposalId,
        claimText: '',
        evidenceUrl: '',
      }))
      setInspectId(proposalId)
      setNotice({
        tone: 'success',
        message:
          'Claim added. Add more claims or run permissionless verification when ready.',
      })
      await loadProposal(proposalId, false)
    } catch (cause) {
      setTransaction({
        phase: 'error',
        action: 'addClaim',
        message: errorMessage(cause, 'Claim submission failed.'),
      })
    }
  }

  async function handleVerify() {
    const error = validateProposalId(inspectId)
    setInspectError(error)
    if (error || !requireWallet()) return
    setNotice(null)
    try {
      await verifyProposal(
        wallet.address!,
        inspectId,
        phaseHandler('verify'),
      )
      setNotice({
        tone: 'success',
        message:
          'Verification finalized with a fresh on-chain verdict.',
      })
      await loadProposal(inspectId, false)
    } catch (cause) {
      setTransaction({
        phase: 'error',
        action: 'verify',
        message: errorMessage(cause, 'Verification failed.'),
      })
    }
  }

  async function handleWithdraw() {
    if (!proposal || !requireWallet()) return
    setNotice(null)
    try {
      await withdrawProposal(
        wallet.address!,
        proposal.proposalId,
        phaseHandler('withdraw'),
      )
      setNotice({
        tone: 'success',
        message:
          'Proposal withdrawn by the author; the verification gate is closed.',
      })
      await loadProposal(proposal.proposalId, false)
    } catch (cause) {
      setTransaction({
        phase: 'error',
        action: 'withdraw',
        message: errorMessage(cause, 'Withdrawal failed.'),
      })
    }
  }

  const canWithdraw = Boolean(
    wallet.address &&
      proposal &&
      !previewMode &&
      CONTRACT_ADDRESS_CONFIGURED &&
      proposal.state !== 2 &&
      wallet.address.toLowerCase() === proposal.author.toLowerCase(),
  )

  function handleSample() {
    setInspectId(SAMPLE_PROPOSAL_ID)
    setInspectError(undefined)
    setClaimForm(SAMPLE_CLAIM)
    void loadProposal(SAMPLE_PROPOSAL_ID)
  }

  return (
    <div className="app-shell">
      <Header
        address={wallet.address}
        connecting={wallet.connecting}
        hasProvider={wallet.hasProvider}
        onConnect={wallet.connect}
        onDisconnect={wallet.disconnect}
      />
      {notice && (
        <div className={`notice notice-${notice.tone}`} role="status">
          {notice.tone === 'success' ? (
            <CheckCircle2 size={17} />
          ) : (
            <Info size={17} />
          )}
          <span>{notice.message}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss"
          >
            <X size={15} />
          </button>
        </div>
      )}
      <main className="main-content">
        <section className="page-heading">
          <div>
            <p className="eyebrow">Evidence-backed DAO governance</p>
            <h1>DAO Proposal Fact-Check Console</h1>
            <p>
              Register a public proposal and up to five factual claims with
              evidence links. GenLayer validators independently fetch every
              source, compare supported, contradicted, and insufficient claim
              masks, and store a deterministic verdict with a live gate.
            </p>
          </div>
          <div className="heading-meta">
            <span>
              <ShieldCheck size={16} /> Validator-read evidence
            </span>
            <span>
              <WalletCards size={16} /> Permissionless verification
            </span>
          </div>
        </section>

        {!CONTRACT_ADDRESS_CONFIGURED && (
          <div className="preview-banner" role="status">
            <span className="preview-badge">Deployment placeholder</span>
            <p>
              The contract address is not configured yet. This console is
              showing a bundled read-only sample preview; root will deploy and
              patch <code>VITE_CONTRACT_ADDRESS</code> and{' '}
              <code>VITE_SOURCE_URL</code>.
            </p>
          </div>
        )}

        <TransactionBanner state={transaction} />

        <div className="workbench-grid">
          <ProposalPanel
            form={proposalForm}
            errors={proposalErrors}
            busy={busy}
            connected={Boolean(wallet.address)}
            previewMode={!CONTRACT_ADDRESS_CONFIGURED}
            onChange={updateProposal}
            onReset={() => {
              setProposalForm(NEW_PROPOSAL)
              setProposalErrors({})
            }}
            onSubmit={() => void handleRegister()}
          />
          <ClaimPanel
            form={claimForm}
            errors={claimErrors}
            busy={busy}
            connected={Boolean(wallet.address)}
            previewMode={!CONTRACT_ADDRESS_CONFIGURED}
            activeProposal={proposal}
            onChange={updateClaim}
            onReset={() => {
              setClaimForm(NEW_CLAIM)
              setClaimErrors({})
            }}
            onUseSample={() => {
              setClaimForm(SAMPLE_CLAIM)
              setClaimErrors({})
            }}
            onSubmit={() => void handleAddClaim()}
          />
          <VerifyPanel
            inspectId={inspectId}
            inspectError={inspectError}
            proposal={proposal}
            previewMode={!CONTRACT_ADDRESS_CONFIGURED}
            busy={busy}
            connected={Boolean(wallet.address)}
            onChange={(value) => {
              setInspectId(value)
              setInspectError(undefined)
            }}
            onRead={() => void loadProposal(inspectId)}
            onVerify={() => void handleVerify()}
            onSample={handleSample}
          />
        </div>

        <ResultPanel
          proposal={proposal}
          verified={verified}
          reading={reading}
          busy={busy}
          previewMode={previewMode}
          canWithdraw={canWithdraw}
          onWithdraw={() => void handleWithdraw()}
        />

        <section className="reference-band">
          <div className="reference-intro">
            <p className="eyebrow">Claim masks in, verdict out</p>
            <h2>One structured extraction. Four fail-closed outcomes.</h2>
            <p>
              Validators independently re-fetch the proposal and every evidence
              source, then compare three disjoint claim masks and source
              consistency. Contract code, not an LLM, applies the verdict
              table and exposes the live verification gate.
            </p>
          </div>
          <div className="policy-list">
            <div>
              <span className="policy-dot clear" />
              <div>
                <strong>Verified</strong>
                <p>Every registered claim is supported and sources agree.</p>
              </div>
            </div>
            <div>
              <span className="policy-dot blocked" />
              <div>
                <strong>Disputed</strong>
                <p>At least one claim is contradicted by its evidence.</p>
              </div>
            </div>
            <div>
              <span className="policy-dot review" />
              <div>
                <strong>Insufficient or review required</strong>
                <p>
                  Missing support yields INSUFFICIENT; unreadable or conflicting
                  sources fail closed to REVIEW_REQUIRED.
                </p>
              </div>
            </div>
          </div>
          <div className="reference-links">
            <a href={SOURCE_URL} target="_blank" rel="noreferrer">
              <GitBranch size={16} /> Console source
            </a>
            <a
              href={CONTRACT_SOURCE_URL}
              target="_blank"
              rel="noreferrer"
            >
              <BookOpenCheck size={16} /> Contract & tests
            </a>
            {CONTRACT_ADDRESS_CONFIGURED ? (
              <a href={CONTRACT_URL} target="_blank" rel="noreferrer">
                <ExternalLink size={16} /> Deployed contract
              </a>
            ) : (
              <span className="reference-pending">
                <ExternalLink size={16} /> Deployed contract pending
              </span>
            )}
          </div>
        </section>

        <section className="sample-note">
          <span className="sample-live" />
          Read-only sample files:
          <a href={SAMPLE_PROPOSAL_URL} target="_blank" rel="noreferrer">
            proposal.md
          </a>
          {SAMPLE_EVIDENCE_URLS.map((url, index) => (
            <span className="sample-link-group" key={url}>
              <span aria-hidden="true">/</span>
              <a href={url} target="_blank" rel="noreferrer">
                evidence-{index + 1}.md
              </a>
            </span>
          ))}
        </section>
      </main>
      <footer className="app-footer">
        <span>
          <FileCheck2 size={13} /> DAO Proposal Fact-Check Console
        </span>
        <span>
          <WalletCards size={13} /> Public reads · wallet-signed writes ·
          gasless StudioNet · policy {POLICY_VERSION}
        </span>
      </footer>
    </div>
  )
}

export default App
