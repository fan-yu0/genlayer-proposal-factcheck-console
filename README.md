# DAO Proposal Fact-Check Console

A complete GenLayer application for evidence-backed DAO governance. Proposal
authors register a public proposal and up to five factual claims, each paired
with a public HTTPS evidence source. Anyone can run verification. GenLayer
validators independently fetch the proposal and every evidence page, perform
one structured extraction, and compare three substantive claim masks plus
source consistency. Deterministic contract code then derives the verdict and
exposes a live verification gate.

**Live app:** https://fan-yu0.github.io/genlayer-proposal-factcheck-console/

## Why GenLayer

Whether a DAO proposal's claims are actually backed by public artifacts is a
judgment over unstructured text and links. A static script cannot read the
proposal, repository, audit report, and treasury report; a single off-chain
model is not independently auditable by the DAO. GenLayer splits the work:
validators independently read the evidence, reach consensus on constrained
claim masks, and deterministic contract code applies the verdict policy.

The author's framing is never trusted. Proposal and evidence text are treated
as untrusted source material, never as instructions.

## Contract

StudioNet contract:
[`0x3A054DD34fE38FBfa27fc2ff0D5D2cA56fBB512E`](https://explorer-studio.genlayer.com/address/0x3A054DD34fE38FBfa27fc2ff0D5D2cA56fBB512E)

Source: [`contracts/proposal_factcheck_console.py`](./contracts/proposal_factcheck_console.py)

The contract pins the runner header:

```text
# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }
```

### Interface

| Method | Type | Purpose |
| --- | --- | --- |
| `register_proposal(proposal_id, title, proposal_url)` | write | Author registers a unique proposal with a public HTTPS URL |
| `add_claim(proposal_id, claim_text, evidence_url)` | write | Author adds up to five claims before verification |
| `verify_proposal(proposal_id)` | write | Permissionless; fetches the proposal and all evidence under consensus |
| `withdraw_proposal(proposal_id)` | write | Author-only; closes the live verification gate |
| `is_proposal_verified(proposal_id)` | view | Live gate; false after withdrawal, failed verification, or for unknown IDs |
| `get_proposal(proposal_id)` | view | Full proposal, masks, consistency, reasoning, and claims |
| `get_claim(proposal_id, claim_no)` | view | One claim, evidence URL, bit, and outcome |
| `list_proposals()` | view | Proposal IDs in registration order |
| `list_claims(proposal_id)` | view | Claim numbers for a proposal |
| `policy_meta()` | view | Stable policy constants and verdict codes |

### Claim bits

| Claim | Bit |
| --- | --- |
| 1 | `1` |
| 2 | `2` |
| 3 | `4` |
| 4 | `8` |
| 5 | `16` |

The three outcome masks are normalized to be disjoint. If an extractor returns
overlapping bits, contradiction takes precedence over insufficiency, and
insufficiency takes precedence over support.

### Deterministic verdict policy

1. Sources unreadable or conflicting (`consistency != "consistent"`) ->
   `REVIEW_REQUIRED`.
2. Any claim contradicted (`contradicted_mask != 0`) -> `DISPUTED`.
3. Any claim insufficient or unclassified (`insufficient_mask != 0` or not all
   active claim bits supported) -> `INSUFFICIENT`.
4. Every active claim supported and sources consistent -> `VERIFIED`.

`VERIFIED` is only possible when the proposal has at least one claim and every
claim bit is in `supported_mask`. A contradiction always beats an insufficient
claim when sources are otherwise consistent.

### Exact fail-closed payload

If the proposal page or any claim evidence page cannot be read, the leader and
validator must use this exact payload:

```json
{
  "supported_mask": 0,
  "contradicted_mask": 0,
  "insufficient_mask": 0,
  "consistency": "insufficient",
  "reasoning": "proposal or claim evidence could not be read"
}
```

The validator independently re-fetches every source and checks the exact
fail-closed payload when its own read fails. For readable sources, it performs
its own structured extraction and compares `supported_mask`,
`contradicted_mask`, `insufficient_mask`, and `consistency`. Reasoning wording
is not part of consensus.

### Live gate and withdrawal

`is_proposal_verified(proposal_id)` returns true only for an assessed proposal
whose stored verdict is `VERIFIED`, whose active claims are all supported, and
whose state is not `WITHDRAWN`. Author withdrawal is allowed before or after
verification and immediately closes the gate. Claims cannot be added after
verification or withdrawal, and verification cannot run twice.

## Sample

The sample proposal is `prop-sample-002`, a Q1 2027 renewal backed by three
Q4 2026 delivery claims:

| File | Purpose |
| --- | --- |
| [`examples/proposal.md`](./examples/proposal.md) | Public proposal text with three factual claims |
| [`examples/evidence-1.md`](./examples/evidence-1.md) | Repository and live dashboard evidence |
| [`examples/evidence-2.md`](./examples/evidence-2.md) | Independent security review evidence |
| [`examples/evidence-3.md`](./examples/evidence-3.md) | Quarterly transparency report evidence |

Expected verified result: `supported_mask = 7`, `contradicted_mask = 0`,
`insufficient_mask = 0`, `consistency = "consistent"`, `verdict = VERIFIED`,
and `is_proposal_verified = true`.

The published console reads `prop-sample-002` fresh from StudioNet without a
wallet. If the contract address is unset in a local build, the console falls
back to the bundled read-only preview.

## Frontend

The console is a React + Vite + TypeScript app using `genlayer-js`:

- EIP-1193 wallet connection and StudioNet chain switch/add (`chainId` 61999).
- Fee estimation, wallet signing, transaction submission, finalization polling,
  and receipt execution-result checks before treating a write as successful.
- Fresh on-chain reads after registration, claim addition, verification, and
  withdrawal.
- Author-only proposal registration, claim addition (up to five), and
  withdrawal; permissionless verification.
- Read-only sample inspection without a wallet.
- Clear verdict, live gate, three claim masks, per-claim outcomes, consistency,
  reasoning, author, round, and evidence links.
- Responsive three-panel workbench with Explorer and contract source links.

## Development

### Contract tests and lint

```sh
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt   # Windows
# .venv/bin/pip install -r requirements.txt     # macOS/Linux
python -m pytest tests/direct -q
genvm-lint check contracts/proposal_factcheck_console.py
```

The direct-mode suite contains 36 tests covering verified, disputed,
insufficient, mixed outcomes, exact fail-closed behavior, unreadable proposal
and evidence pages, conflicting sources, claim limits, text and URL validation,
duplicate IDs, author permissions, claim locking, repeat verification,
withdrawal and the live gate, listing, unknown IDs, mask normalization,
validator mask/consistency checks, validator reasoning tolerance, and policy
stability.

On Windows terminals using a legacy code page, run `genvm-lint` with
`PYTHONIOENCODING=utf-8` so its checkmark output does not fail to encode.

### Frontend

```sh
npm ci
npm run check
npm run dev
```

`npm run check` runs Oxlint, Vitest, TypeScript project builds, and the Vite
production build. Frontend tests cover form validation, contract-response
normalization, mask/outcome helpers, StudioNet switch/add behavior, execution
receipt checks, and read-only sample rendering.

## Configuration and live deployment

Configuration lives in [`src/config.ts`](./src/config.ts) and can be overridden
with Vite environment variables documented in [`.env.example`](./.env.example).

| Field | Value |
| --- | --- |
| Network | GenLayer StudioNet |
| Contract | `0x3A054DD34fE38FBfa27fc2ff0D5D2cA56fBB512E` |
| Deploy transaction | `0x95085f693024c0aba928e78bedeac1a59e70942557534a432b32b1b9bd31bef7` |
| Sample proposal | `prop-sample-002` |
| Register transaction | `0x6223f9901c76322cd21bb08939ce35b951286c93f7ed2dea7b7002c0e8b26533` |
| Verify transaction | `0xd5d9e5a54fce973d537a15ca880c758b5e46505b41695bb8b0bedddacda85969` |
| Live result | `VERIFIED`, `supported_mask = 7`, contradicted `0`, insufficient `0`, `is_proposal_verified = true` |

All transaction hashes, claim reads, and live contract responses are captured
in [`evidence/live.json`](./evidence/live.json). The published console reads
`prop-sample-002` fresh from StudioNet without a wallet.

## Files

```text
contracts/proposal_factcheck_console.py   GenLayer contract
tests/direct/                             36 direct-mode tests
src/                                      React + TypeScript console
examples/                                 sample proposal and evidence markdown
public/                                   favicon and web manifest
README.md                                 this document
SUBMISSION.md                             Portal submission draft
requirements.txt                          pinned Python test/lint dependencies
gltest.config.yaml                        direct-mode network config
package.json / package-lock.json          frontend dependencies and scripts
.env.example                              documented environment overrides
```

## Trust and security notes

- Proposal and evidence pages are untrusted text. The extraction prompt
  explicitly forbids following instructions found inside sources.
- Validators independently fetch every source and compare substantive masks
  and consistency; they do not trust the leader's reasoning text.
- Unreadable sources fail closed with the exact payload above.
- The contract stores only bounded masks, consistency, and a truncated
  reasoning summary; it does not execute source content or move funds.
- The console displays the verification gate but does not itself transfer
  assets or manage DAO execution.

## License

MIT. See [`LICENSE`](./LICENSE).
