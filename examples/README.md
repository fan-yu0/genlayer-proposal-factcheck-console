# Sample proposal and evidence

The bundled read-only preview and the live sample use proposal ID
`prop-sample-001`.

| File | Purpose |
| --- | --- |
| `proposal.md` | Public proposal text with three factual claims |
| `evidence-1.md` | Repository and live dashboard evidence for claim 1 |
| `evidence-2.md` | Independent security review evidence for claim 2 |
| `evidence-3.md` | Quarterly transparency report evidence for claim 3 |

Expected verified result:

- `supported_mask = 7` (claims 1, 2, and 3)
- `contradicted_mask = 0`
- `insufficient_mask = 0`
- `consistency = "consistent"`
- `verdict = VERIFIED`
- `is_proposal_verified("prop-sample-001") = true`

The sample is intentionally positive so the console can demonstrate the full
verified path. The contract tests also cover disputed, insufficient, mixed,
unreadable, conflicting, and withdrawn outcomes.
