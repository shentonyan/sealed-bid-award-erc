# ERC-8469 submission review

## Review closure — 2026-11-28

The `review/erc-8469-conformance` slice addresses the two blocking comments and the
applicable non-blocking comments from 2026-11-27. It changes no ABI, pricing rule,
custody behavior, funds flow or golden-vector content.

- The Motivation now describes ERC-8183 as leaving bidding outside its standard,
  with its informative example verifying an off-chain selection on-chain. Merged
  [ERC-8414](https://github.com/ethereum/ERCs/blob/master/ERCS/erc-8414.md) is named and linked; references
  to the unmerged task-market draft are removed or genericized.
- ERC-8183 `jobId` and token `tokenId` are documented as `uint256` identifiers that
  are left-padded. RFC 2119 prohibitions use `MUST NOT`, and the Specification now
  recommends `award.vickrey` by default for single-unit price-binding tenders.
- Terms define Companion and admissible non-empty award. Payment-binding and
  execution-binding are labeled (a) and (b). The tender nonce starts at zero and
  hashes its pre-increment value; the reference `MAX_BIDDERS()` returns 256.
- Payment denomination and content encoding/hash algorithm publication channels are
  stated. Slash-recipient and zero-commitment requirements match the existing
  Solidity behavior, and burn address is defined by non-recoverability. The
  `EXTCODEHASH` citation links EIP-1052.
- The YAML description is a full sentence, API is expanded at first body use, and
  the ERC uses American spelling. The IAwardMechanism comments say seven conditions.
- Per the upstream editor's request, the submission asset directory is renamed to
  `assets/erc-8469/`. README references use that source path. The ERC's attachment
  links use `assets/eip-8469/`, matching the upstream Jekyll merge that renames ERC
  asset directories for publication; the offline local check resolves those links
  to the `assets/erc-8469/` mirror. `erc/erc-8469.md` remains the local mirror.
- `scripts/check-submission.mjs` and `npm run check:submission` deterministically
  check source/asset equality (excluding adapters), vector equality, relative
  Markdown links (including the website asset-path alias) and absence of the retired
  asset directory. The check is offline, uses an explicit upstream-EIP allowlist,
  and runs both in `npm test` and CI.

Validation evidence:

- `npm ci` completed from the unchanged lockfile. `npm test` passed 1,075
  JavaScript/EVM assertions and the submission conformance check.
- `npm run check:submission` passed: 9 assets match source, award vectors match,
  20 relative Markdown links resolve and the retired asset path is absent.
- Foundry v1.10.1 passed all 30 tests, including fuzzing; no failures or skips.
- Lean 4.34 checked both proof files with no `sorry`. Printed axioms are standard:
  `propext`, `Classical.choice` and `Quot.sound` for Vickrey truthfulness;
  `propext` and `Quot.sound` for posted-price dominance; none for the fixed-reward
  counterexample.
- `npm ci` reported 3 vulnerabilities in the existing locked dependency tree
  (1 low, 2 high). No dependency upgrade or audit fix was run.
- Reference CI run `46046192603` passed all Lean, EVM and Foundry jobs at
  `5bc91f5`. Upstream PR CI run `46046211194` passed all six jobs at `634e67b`,
  including EIP Validator and full-site HTMLProofer.

No unresolved review-blocking semantic choice was needed for this slice. The ERC
still leaves integration-specific choices open: the concrete burn address and any
indirect recovery paths, the content descriptor/registry schema, and capacity
registry and operator-identity design. The reference tender checks only the
on-chain slash-recipient conditions it can enforce; it cannot infer indirect
recoverability. Upstream review and merge remain pending.

## Capacity review follow-up — 2026-10-29

The response to ted0x's discussion post 21 adds capacity-dependent execution
requirements and separates award execution from subsequent fulfillment. Scarce
execution prerequisites are reserved before accepting commitments, enforced at
the tender entry point, shared across conflicting tenders and handed to the
target atomically. Losing/void reservations release only after finalization;
winning service capacity remains held for the target's work lifecycle.

The optional one-slot example and 29 regression assertions are described in
[capacity-admission.md](capacity-admission.md). They reproduce the late-check
failure and exercise admission bypass prevention, binding, handoff, completion,
losing/void release and rollback. They are test-only integrations with trusted
capacity identities, not a production registry or a joint multi-tender IC proof.

The core interfaces and ABI are unchanged. The reference implementation's
`commitBid` is `public virtual` to permit an admission subclass to call the core
after its checks; default behavior is retained. Source and submission assets match.

## Current status — 2026-10-27

Editor associate abcoathup assigned ERC-8469 in PR review comment 4384323800
and supplied the updated forum URL in comment 4384333447. Both suggestions are
applied: `eip: 8469`, `ERCS/erc-8469.md`, and the new `discussions-to` URL.
The submission assets were subsequently moved to `assets/erc-8469/` at the
editor's request on 2026-11-27. The `created` date is the number-assignment date,
2026-10-27. The earlier notes below describe the pre-number submission history.

## Initial review — 2026-10-26

The ERC submission contains the specification, two interfaces, the tender, four
mechanisms and their base contract, and JSON award vectors. The adapters are
integration examples maintained here, outside the normative submission assets.

## Content binding

`AwardThenMint.open` takes a nonzero work-description hash. It constructs the full
descriptor using `contentHashFor`: ABI-encoded domain
`keccak256("sealed-bid.task.native.v1")`, work hash, chain id, native asset marker
`address(0)`, integer unit `1` (one native smallest unit), and inner verifier.
That descriptor hash is stored in the job and the tender's `contentHash`.

Settlement supplies the descriptor hash to the integration-specific mint function
and checks the resulting `taskHashOf` atomically. The adapter retains update
authority and has no update function. Fulfillment checks content equality again.
The verifier must be immutable with configuration fixed by its deployment; this
is an integration assumption, not something the companion can infer from an address.

Tests cover nonzero input, exact descriptor encoding, exact initial minted content,
unauthorised updates, a minter ignoring the hash (including rollback), and later
content corruption. A faulty or upgradeable target can still violate the declared
profile; passing an equality check is not proof of target correctness or liveness.

## Authority and economics

The award grants no authority. An adapter may act only as the target's authorised
client or under a pre-authorisation. Passive adapters only validate transitions.
The specification and README scope Vickrey dominance to private costs, quasi-linear
utilities and the stated integration commitments, without collusion or externalities.
Revenue equivalence is not asserted for arbitrary plugins.

## Links and dependencies

The upstream corpus contains ERC-8183 and merged ERC-8414. ERC-8414 is named and
linked at first mention. The unmerged task-market proposal numbered 8195 is not
linked; its composition pattern is described generically. Historical discussion
links remain elsewhere in this repository.

`requires: 20, 165` covers the bond-token and interface-detection requirements.
ERC-8183 is informative composition context, not required to implement the companion.
The offline conformance check compares source and submission assets, checks vector
equality, and validates relative Markdown links against present files or an explicit
upstream-EIP allowlist without network access.

## Validation boundary

JavaScript/EVM tests, Foundry fuzz tests and both core-Lean proof files are run
locally for review closure and repeated in repository CI. Lean proves the
mathematical models; correspondence with Solidity is exercised on finite test
grids, not proved for all executions. The ERC repository's own review and CI may
request further editorial changes.

## Submitted PR and upstream preflight

Submitted as https://github.com/ethereum/ERCs/pull/2114 with status `Draft`.
Development CI run 40210495199 passed: 1,046 JavaScript/EVM assertions, 30 Foundry
tests (including fuzzing), and both Lean files with the axiom checks.

Upstream spelling, Markdown, link and security checks passed. The upstream
`eipw-action` rejects the `erc-draft_...` filename before inspecting its contents
because its filename parser accepts a numeric suffix only. The submission keeps
the official pre-number draft convention rather than claiming a number.

The same document was also checked locally with `eipw-lint-js`, upstream
`config/eipw.toml`, and dependency files from the upstream corpus. Adding a
temporary local-only number and filename yielded zero diagnostics. That number
was never committed or submitted. Editor number assignment is still pending.

## HTML build correction

The initial full-site HTMLProofer run reported six broken attachment links. The
ERC website merge step renames `assets/erc-*` directories to `assets/eip-*`, but
does not rewrite links in the proposal. The pre-number submission therefore used
`assets/eip-draft_sealed_bid_award/` directly so the same paths resolved in the
repository and the built website.

Upstream run 40212331301 confirmed that HTMLProofer and DNS Validator passed for
that attachment-path fix. A separate local `markdownlint-cli2` run with the
upstream configuration found two missing blank lines before citation fences;
those were corrected. Number assignment removed the filename gate, and the
editor's 2026-11-27 request moved the source assets to `assets/erc-8469/`.

The first numbered-site run (`46042532939`) reproduced the six attachment failures
because the proposal still linked to the source directory name. The final proposal
keeps the requested `assets/erc-8469/` source directory but links to the published
`assets/eip-8469/` paths. The local offline check explicitly maps that publication
alias to the source mirror. Upstream run `46046211194` passed the full-site
HTMLProofer and every other PR check.
