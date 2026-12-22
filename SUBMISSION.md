# Portal submission draft

> **Publication placeholders:** root will create the GitHub repository, deploy
> the contract, publish the site, seed the live sample, and replace every
> `REPLACE_WITH_...` value below before submitting to Portal.

## Category

Builder -> Projects

## Contribution date

2026-12-22

## Title

DAO Proposal Fact-Check Console

## One-line summary

A live GenLayer console where DAO proposal authors register up to five factual
claims, validators independently check public evidence, and deterministic code
exposes a verified or disputed verdict and live gate.

## Description

DAO Proposal Fact-Check Console is a complete GenLayer application for
evidence-backed governance review. An author registers a public proposal and up
to five factual claims, each with a public HTTPS evidence URL. Anyone can call
`verify_proposal`; validators independently fetch the proposal and every
evidence source, perform one structured extraction, and compare three
substantive masks (`supported_mask`, `contradicted_mask`, `insufficient_mask`)
plus source consistency. Deterministic contract code then returns VERIFIED
only when every claim is supported, DISPUTED when any claim is contradicted,
INSUFFICIENT when any claim lacks support and none is contradicted, or
REVIEW_REQUIRED with an exact fail-closed payload when sources are unreadable
or conflicting. `is_proposal_verified` is a live gate that closes after
author-only withdrawal. The React/Vite console handles wallet connection,
StudioNet switch/add, fee estimation, signing, finalization, execution checks,
fresh reads, proposal registration, claim submission, permissionless
verification, withdrawal, and read-only sample inspection without a wallet.
The repository includes 36 direct-mode contract tests, 25 frontend tests,
sample proposal/evidence markdown, and deployment placeholders.

## Usage step 1

Open the published console and inspect `prop-sample-001` without connecting a
wallet. The bundled preview or live sample shows VERIFIED,
`supported_mask = 7`, `contradicted_mask = 0`, `insufficient_mask = 0`, and
`is_proposal_verified = true`.

## Expected verification result

The sample shows `VERIFIED` with all three claims supported, zero contradicted
and zero insufficient bits, consistency `consistent`, and the live gate open.
After the author withdraws the proposal, `is_proposal_verified` becomes false.
Unreadable or conflicting sources produce `REVIEW_REQUIRED` with the exact
fail-closed masks and reasoning.

## Links

- Website: `https://REPLACE_WITH_GITHUB_OWNER.github.io/genlayer-proposal-factcheck-console/`
- Repository: `https://github.com/REPLACE_WITH_GITHUB_OWNER/genlayer-proposal-factcheck-console`
- Contract: `https://explorer-studio.genlayer.com/address/REPLACE_WITH_CONTRACT_ADDRESS`
- Contract source: `https://github.com/REPLACE_WITH_GITHUB_OWNER/genlayer-proposal-factcheck-console/blob/main/contracts/proposal_factcheck_console.py`
- Contract tests: `https://github.com/REPLACE_WITH_GITHUB_OWNER/genlayer-proposal-factcheck-console/tree/main/tests/direct`
- Required evidence: `https://github.com/REPLACE_WITH_GITHUB_OWNER/genlayer-proposal-factcheck-console`

## Submission status

- `python -m pytest tests/direct -q` -> 36 passed.
- `genvm-lint check contracts/proposal_factcheck_console.py` -> lint and
  validation passed (10 methods: 6 view, 4 write).
- `npm run check` -> Oxlint clean, 25 frontend tests passed, production build
  successful.
- Deployment, live sample transactions, and Portal submission are pending root
  publication.
