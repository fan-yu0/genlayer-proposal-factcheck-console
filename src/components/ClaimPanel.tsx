import { ListChecks, RotateCcw, Sparkles } from 'lucide-react'
import { CLAIM_TEXT_MAX, MAX_CLAIMS } from '../config'
import type { ClaimErrors } from '../lib/validation'
import type { ClaimForm, ProposalRecord } from '../types'
import { Field } from './Field'

interface ClaimPanelProps {
  form: ClaimForm
  errors: ClaimErrors
  busy: boolean
  connected: boolean
  previewMode: boolean
  activeProposal: ProposalRecord | null
  onChange: (field: keyof ClaimForm, value: string) => void
  onReset: () => void
  onUseSample: () => void
  onSubmit: () => void
}

export function ClaimPanel({
  form,
  errors,
  busy,
  connected,
  previewMode,
  activeProposal,
  onChange,
  onReset,
  onUseSample,
  onSubmit,
}: ClaimPanelProps) {
  const sameProposal =
    activeProposal?.proposalId === form.proposalId.trim().toLowerCase()
  const activeCount = sameProposal ? activeProposal.claimCount : 0
  const limitReached = sameProposal && activeCount >= MAX_CLAIMS
  const locked =
    sameProposal && activeProposal && activeProposal.state !== 0
  const disabled =
    busy || !connected || previewMode || limitReached || Boolean(locked)
  const remaining = Math.max(MAX_CLAIMS - activeCount, 0)

  return (
    <section className="tool-panel">
      <div className="panel-heading">
        <span className="panel-icon secondary">
          <ListChecks size={20} />
        </span>
        <div>
          <h2>Add factual claims</h2>
          <p>Up to five claims, each with public HTTPS evidence.</p>
        </div>
        <button
          type="button"
          className="text-button"
          onClick={onUseSample}
        >
          <Sparkles size={13} /> Sample
        </button>
      </div>
      <div className="form-stack">
        <Field label="Proposal ID" error={errors.proposalId}>
          <input
            value={form.proposalId}
            onChange={(event) =>
              onChange('proposalId', event.target.value)
            }
            placeholder="prop-2026-002"
          />
        </Field>
        <div className="claim-status">
          <span className="status-pill">
            {sameProposal
              ? `${activeCount} / ${MAX_CLAIMS} claims`
              : 'No proposal loaded'}
          </span>
          {sameProposal && activeProposal && (
            <span className="status-note">
              {activeProposal.state === 2
                ? 'Withdrawn — claims locked'
                : activeProposal.state === 1
                  ? 'Verified — claims locked'
                  : limitReached
                    ? 'Claim limit reached'
                    : `${remaining} remaining`}
            </span>
          )}
        </div>
        <div className="claim-progress" aria-hidden="true">
          <span
            className="claim-progress-fill"
            style={{
              width: `${Math.min((activeCount / MAX_CLAIMS) * 100, 100)}%`,
            }}
          />
        </div>
        <Field
          label="Claim"
          hint={`${form.claimText.trim().length} / ${CLAIM_TEXT_MAX}`}
          error={errors.claimText}
        >
          <textarea
            rows={3}
            maxLength={CLAIM_TEXT_MAX}
            value={form.claimText}
            onChange={(event) =>
              onChange('claimText', event.target.value)
            }
            placeholder="State one concrete, checkable claim."
          />
        </Field>
        <Field
          label="Public evidence URL"
          hint="HTTPS"
          error={errors.evidenceUrl}
        >
          <input
            type="url"
            value={form.evidenceUrl}
            onChange={(event) =>
              onChange('evidenceUrl', event.target.value)
            }
            placeholder="https://evidence.example.org/..."
          />
        </Field>
      </div>
      <div className="screen-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={onReset}
        >
          <RotateCcw size={15} /> Reset
        </button>
        <button
          type="button"
          className="primary-button"
          disabled={disabled}
          onClick={onSubmit}
        >
          {previewMode
            ? 'Configure contract'
            : connected
              ? 'Add claim on GenLayer'
              : 'Connect wallet'}
        </button>
      </div>
      <p className="panel-footnote">
        Evidence is fetched by validators directly. Claims are locked once
        verification runs.
      </p>
    </section>
  )
}
