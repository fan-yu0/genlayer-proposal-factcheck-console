import { Landmark, RotateCcw } from 'lucide-react'
import type { ProposalErrors } from '../lib/validation'
import type { ProposalForm } from '../types'
import { Field } from './Field'

interface ProposalPanelProps {
  form: ProposalForm
  errors: ProposalErrors
  busy: boolean
  connected: boolean
  previewMode: boolean
  onChange: (field: keyof ProposalForm, value: string) => void
  onReset: () => void
  onSubmit: () => void
}

export function ProposalPanel({
  form,
  errors,
  busy,
  connected,
  previewMode,
  onChange,
  onReset,
  onSubmit,
}: ProposalPanelProps) {
  const disabled = busy || !connected || previewMode
  return (
    <section className="tool-panel">
      <div className="panel-heading">
        <span className="panel-icon">
          <Landmark size={20} />
        </span>
        <div>
          <h2>Register a proposal</h2>
          <p>Anchor the public proposal and its author.</p>
        </div>
        <button type="button" className="text-button" onClick={onReset}>
          <RotateCcw size={13} /> Reset
        </button>
      </div>
      <div className="form-stack">
        <div className="form-grid">
          <Field label="Proposal ID" error={errors.proposalId}>
            <input
              value={form.proposalId}
              onChange={(event) =>
                onChange('proposalId', event.target.value)
              }
              placeholder="prop-2026-002"
            />
          </Field>
          <Field label="Title" error={errors.title}>
            <input
              value={form.title}
              onChange={(event) => onChange('title', event.target.value)}
              placeholder="Fund OpenGov Data Index"
            />
          </Field>
        </div>
        <Field
          label="Public proposal URL"
          hint="HTTPS"
          error={errors.proposalUrl}
        >
          <input
            type="url"
            value={form.proposalUrl}
            onChange={(event) =>
              onChange('proposalUrl', event.target.value)
            }
            placeholder="https://forum.example.org/proposals/..."
          />
        </Field>
      </div>
      <button
        type="button"
        className="primary-button full-width"
        disabled={disabled}
        onClick={onSubmit}
      >
        {previewMode
          ? 'Configure contract to register'
          : connected
            ? 'Register proposal on GenLayer'
            : 'Connect wallet to register'}
      </button>
      <p className="panel-footnote">
        Only the author can add claims or withdraw. Verification itself is
        permissionless.
      </p>
    </section>
  )
}
