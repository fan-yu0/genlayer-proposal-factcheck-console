import { Search, ShieldCheck } from 'lucide-react'
import type { ProposalRecord } from '../types'
import { Field } from './Field'

interface VerifyPanelProps {
  inspectId: string
  inspectError?: string
  proposal: ProposalRecord | null
  previewMode: boolean
  busy: boolean
  connected: boolean
  onChange: (value: string) => void
  onRead: () => void
  onVerify: () => void
  onSample: () => void
}

export function VerifyPanel({
  inspectId,
  inspectError,
  proposal,
  previewMode,
  busy,
  connected,
  onChange,
  onRead,
  onVerify,
  onSample,
}: VerifyPanelProps) {
  const canVerify = Boolean(
    proposal &&
      proposal.state === 0 &&
      proposal.claimCount > 0 &&
      connected &&
      !busy &&
      !previewMode,
  )

  let statusText = 'Read any proposal without connecting a wallet.'
  if (previewMode) {
    statusText =
      'Read-only sample preview. Set VITE_CONTRACT_ADDRESS to enable live StudioNet reads and writes.'
  } else if (proposal) {
    if (proposal.state === 2) {
      statusText = 'Withdrawn by the author. The verification gate is closed.'
    } else if (proposal.state === 1) {
      statusText = `Verification complete with ${proposal.claimCount} claim${proposal.claimCount === 1 ? '' : 's'}.`
    } else if (proposal.claimCount === 0) {
      statusText = 'Add at least one claim before running verification.'
    } else {
      statusText = `Draft ready: ${proposal.claimCount} claim${proposal.claimCount === 1 ? '' : 's'} registered.`
    }
  }

  return (
    <section className="tool-panel">
      <div className="panel-heading">
        <span className="panel-icon tertiary">
          <ShieldCheck size={20} />
        </span>
        <div>
          <h2>Verify or inspect</h2>
          <p>Permissionless verification; public reads need no wallet.</p>
        </div>
        <button
          type="button"
          className="text-button"
          onClick={onSample}
        >
          Load sample
        </button>
      </div>
      <div className="form-stack">
        <Field label="Proposal ID" error={inspectError}>
          <input
            value={inspectId}
            onChange={(event) => onChange(event.target.value)}
            placeholder="prop-sample-001"
          />
        </Field>
        <div className="verify-status">
          <span className="status-dot" />
          <span>{statusText}</span>
        </div>
      </div>
      <div className="screen-actions">
        <button
          type="button"
          className="secondary-button"
          disabled={busy}
          onClick={onRead}
        >
          <Search size={15} /> Read proposal
        </button>
        <button
          type="button"
          className="primary-button"
          disabled={!canVerify}
          onClick={onVerify}
        >
          <ShieldCheck size={15} /> Run verification
        </button>
      </div>
      <div className="read-only-note">
        <ShieldCheck size={15} />
        <span>
          Verification is permissionless: anyone can pay to run it, but the
          contract only records the validator-agreed result once.
        </span>
      </div>
    </section>
  )
}
