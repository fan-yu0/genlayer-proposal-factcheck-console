import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  CircleAlert,
  CircleSlash,
  ExternalLink,
  FileSearch,
  Link2,
  LoaderCircle,
  RotateCcw,
  Scale,
  ShieldQuestion,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import {
  CONTRACT_ADDRESS_CONFIGURED,
  CONTRACT_SOURCE_URL,
  CONTRACT_URL,
  MAX_CLAIMS,
  verdictMeta,
} from '../config'
import { formatMask, outcomeMeta } from '../lib/masks'
import type { ProposalRecord } from '../types'

interface ResultPanelProps {
  proposal: ProposalRecord | null
  verified: boolean
  reading: boolean
  busy: boolean
  previewMode: boolean
  canWithdraw: boolean
  onWithdraw: () => void
}

const STATE_LABELS: Record<number, string> = {
  0: 'Draft',
  1: 'Assessed',
  2: 'Withdrawn',
}

function claimTone(outcome: number): string {
  const meta = outcomeMeta(outcome)
  return meta.tone
}

export function ResultPanel({
  proposal,
  verified,
  reading,
  busy,
  previewMode,
  canWithdraw,
  onWithdraw,
}: ResultPanelProps) {
  if (reading) {
    return (
      <section className="result-panel loading-state">
        <LoaderCircle className="spin" size={23} /> Reading the live proposal
        and verification gate...
      </section>
    )
  }
  if (!proposal) {
    return (
      <section className="result-panel empty-state">
        <span className="empty-icon">
          <FileSearch size={24} />
        </span>
        <div>
          <h2>No proposal loaded</h2>
          <p>
            Load the sample or enter a proposal ID. Public reads never require a
            wallet.
          </p>
        </div>
      </section>
    )
  }

  const withdrawn = proposal.state === 2
  const meta = verdictMeta(proposal.verdict, proposal.state)
  const tone = withdrawn ? 'blocked' : meta.tone
  const Icon = withdrawn
    ? CircleSlash
    : proposal.verdict === 1
      ? CheckCircle2
      : proposal.verdict === 2
        ? XCircle
        : proposal.verdict === 3
          ? CircleAlert
          : proposal.verdict === 4
            ? ShieldQuestion
            : FileSearch

  const stateLabel = STATE_LABELS[proposal.state] || 'Unknown'
  const hasClaims = proposal.claims.length > 0

  return (
    <section className={`result-panel decision-${tone}`}>
      <div className="decision-hero">
        <span className="decision-icon">
          <Icon size={27} />
        </span>
        <div className="decision-copy">
          <p className="eyebrow">
            {previewMode
              ? 'Read-only sample preview'
              : 'Validator-backed fact-check verdict'}
          </p>
          <h2>{meta.label}</h2>
          <p>
            {withdrawn
              ? meta.description
              : proposal.reasoning || meta.description}
          </p>
        </div>
        <div className="decision-release">
          <span>Live verification gate</span>
          <strong>{verified ? 'Open' : 'Closed'}</strong>
          <code>{proposal.proposalId}</code>
        </div>
      </div>

      <div className="metric-strip">
        <div>
          <span>Proposal</span>
          <strong className="metric-small">{proposal.title}</strong>
          <small>{proposal.proposalId}</small>
        </div>
        <div>
          <span>Claims</span>
          <strong>
            {proposal.claimCount}
            <small className="metric-inline"> / {MAX_CLAIMS}</small>
          </strong>
          <small>{proposal.claimCount === 1 ? 'claim registered' : 'claims registered'}</small>
        </div>
        <div>
          <span>Supported</span>
          <strong>{proposal.supportedMask}</strong>
          <small>{formatMask(proposal.supportedMask, proposal.claimCount)}</small>
        </div>
        <div>
          <span>Contradicted</span>
          <strong>{proposal.contradictedMask}</strong>
          <small>
            {formatMask(proposal.contradictedMask, proposal.claimCount)}
          </small>
        </div>
        <div>
          <span>Insufficient</span>
          <strong>{proposal.insufficientMask}</strong>
          <small>
            {formatMask(proposal.insufficientMask, proposal.claimCount)}
          </small>
        </div>
        <div>
          <span>Consistency</span>
          <strong className="metric-small">
            {proposal.consistency || 'unknown'}
          </strong>
          <small>round {proposal.round}</small>
        </div>
      </div>

      <div className="result-grid">
        <section className="result-section">
          <div className="section-title-row">
            <h3>Claim outcomes</h3>
            <span>
              {hasClaims
                ? `${proposal.claims.length} checked claim${proposal.claims.length === 1 ? '' : 's'}`
                : 'No claims registered'}
            </span>
          </div>
          {hasClaims ? (
            <div className="claim-outcome-list">
              {proposal.claims.map((claim) => {
                const outcome = outcomeMeta(claim.outcome)
                const toneName = claimTone(claim.outcome)
                return (
                  <article
                    className={`claim-row claim-${toneName}`}
                    key={claim.claimNo}
                  >
                    <div className="claim-row-head">
                      <div className="claim-title">
                        <span className="claim-number">
                          Claim {claim.claimNo}
                        </span>
                        <code className="claim-bit">bit {claim.bit}</code>
                      </div>
                      <span className={`outcome-badge ${toneName}`}>
                        {toneName === 'clear' && <Check size={12} />}
                        {outcome.label}
                      </span>
                    </div>
                    <p className="claim-text">{claim.text}</p>
                    {claim.evidenceUrl && (
                      <a
                        className="claim-evidence"
                        href={claim.evidenceUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Link2 size={13} /> Evidence source
                        <ArrowUpRight size={12} />
                      </a>
                    )}
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="claim-empty">
              <CircleAlert size={18} />
              <span>
                The author has not added any claims yet. Verification requires
                at least one claim.
              </span>
            </div>
          )}

          <div className="section-title-row reasoning-heading">
            <h3>Masks and reasoning</h3>
            <span>deterministic verdict inputs</span>
          </div>
          <div className="mask-grid">
            <div className="mask-card supported">
              <span>Supported mask</span>
              <strong>{proposal.supportedMask}</strong>
              <small>{formatMask(proposal.supportedMask, proposal.claimCount)}</small>
            </div>
            <div className="mask-card contradicted">
              <span>Contradicted mask</span>
              <strong>{proposal.contradictedMask}</strong>
              <small>
                {formatMask(proposal.contradictedMask, proposal.claimCount)}
              </small>
            </div>
            <div className="mask-card insufficient">
              <span>Insufficient mask</span>
              <strong>{proposal.insufficientMask}</strong>
              <small>
                {formatMask(proposal.insufficientMask, proposal.claimCount)}
              </small>
            </div>
          </div>
          <div className="reasoning-box">
            <span className="reasoning-label">Stored validator reasoning</span>
            <p className="reasoning-text">
              {proposal.reasoning ||
                (withdrawn
                  ? 'The author withdrew the proposal. The live gate is closed.'
                  : 'No verification reasoning has been recorded yet.')}
            </p>
          </div>
          <p className="muted-copy">
            The three masks are disjoint claim bits. Unreadable sources fail
            closed with all masks at zero and a REVIEW_REQUIRED verdict.
          </p>

          <div className="result-links">
            {proposal.proposalUrl && (
              <a href={proposal.proposalUrl} target="_blank" rel="noreferrer">
                Proposal source <ArrowUpRight size={13} />
              </a>
            )}
            <a href={CONTRACT_SOURCE_URL} target="_blank" rel="noreferrer">
              Contract source <ArrowUpRight size={13} />
            </a>
            {CONTRACT_ADDRESS_CONFIGURED ? (
              <a href={CONTRACT_URL} target="_blank" rel="noreferrer">
                Deployed contract <ExternalLink size={13} />
              </a>
            ) : (
              <span className="link-pending">Deployed contract pending</span>
            )}
          </div>
        </section>

        <section className="result-section gate-section">
          <div className="section-title-row">
            <h3>Live gate and authority</h3>
            <span>{previewMode ? 'sample data' : 'fresh read'}</span>
          </div>
          <dl className="evidence-list">
            <div>
              <dt>Verification gate</dt>
              <dd className={verified ? 'ok' : 'warn'}>
                {verified
                  ? 'is_proposal_verified = true'
                  : 'is_proposal_verified = false'}
              </dd>
            </div>
            <div>
              <dt>State</dt>
              <dd className={withdrawn ? 'warn' : 'ok'}>{stateLabel}</dd>
            </div>
            <div>
              <dt>Verdict</dt>
              <dd className={tone === 'clear' ? 'ok' : 'warn'}>
                {meta.shortLabel}
              </dd>
            </div>
            <div>
              <dt>Claims</dt>
              <dd>
                {proposal.claimCount} / {MAX_CLAIMS}
              </dd>
            </div>
            <div>
              <dt>Round</dt>
              <dd>{proposal.round}</dd>
            </div>
            <div className="author-row">
              <dt>Author</dt>
              <dd title={proposal.author}>{proposal.author || 'unavailable'}</dd>
            </div>
          </dl>

          {canWithdraw && !withdrawn && (
            <button
              type="button"
              className="withdraw-button"
              disabled={busy}
              onClick={onWithdraw}
            >
              <RotateCcw size={13} /> Withdraw proposal as author
            </button>
          )}

          <div className="policy-mini">
            <div className="policy-mini-heading">
              <Scale size={15} />
              <span>How the verdict is derived</span>
            </div>
            <div className="policy-mini-row">
              <span className="policy-dot clear" />
              <p>
                <strong>Verified</strong> only when every claim is supported and
                sources are consistent.
              </p>
            </div>
            <div className="policy-mini-row">
              <span className="policy-dot blocked" />
              <p>
                <strong>Disputed</strong> when any claim is contradicted by its
                evidence.
              </p>
            </div>
            <div className="policy-mini-row">
              <span className="policy-dot review" />
              <p>
                <strong>Insufficient</strong> when any claim lacks support and
                none is contradicted.
              </p>
            </div>
            <div className="policy-mini-row">
              <span className="policy-dot neutral" />
              <p>
                <strong>Review required</strong> when sources are unreadable or
                conflicting; fail closed.
              </p>
            </div>
          </div>

          {previewMode && (
            <div className="preview-inline-note">
              <ShieldCheck size={15} />
              <span>
                This sample is bundled for read-only inspection. Configure the
                contract address for fresh StudioNet reads.
              </span>
            </div>
          )}
        </section>
      </div>
    </section>
  )
}
