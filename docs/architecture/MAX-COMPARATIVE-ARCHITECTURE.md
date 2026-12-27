<!-- coderabbit-ai-generated:v1 -->

# MAX comparative architecture study

**27 December 2026 · PARTIAL · Architecture coordination** under the [global programme](MAX-GLOBAL-COMPLETE-PRODUCT-BUILD-OUT.md). [Portfolio and decisions](MAX-COMPLETION-REGISTER.md). No new implementation authority. Private MAX VIRTUAL; public release **NO-GO**.

## Finding

The strongest claim worth testing is **continuity of authority across an entire operation**. Can a person enter a digital institution, commission work, receive the result and return after interruption while every participating service retains control of its own records? Can another party reconstruct which actions were permitted and refuse acceptance? The reviewed MAX evidence supports pieces of this journey. It does not establish the complete journey.

**Comparison method.** Compare the unit of work, who may initiate it, what moves between systems, who can refuse it and what evidence survives. External links below are primary product documentation, research descriptions or standards consulted for this study. They describe different maturity levels. A specification is evidence of prior design; a product manual describes supported behaviour; neither is a test run by MAX. This is a bounded comparison, without an exhaustive patent, literature, historical or private-system search. Silence in a source is an unknown, not evidence of absence.

## Capability comparison

Each ID links conceptually to one row in the implementation gap register below. Adoption means evaluate against the stated contract before committing to a dependency.

| ID / capability | Prior art and actual unit of work | MAX decision and difference to test |
|---|---|---|
| C01 · Operating foundation | [Apple account sign-in](https://support.apple.com/en-us/102609) crosses app boundaries; [App Store review](https://www.apple.com/app-store/) governs distribution. [World Bank DPI](https://www.worldbank.org/ext/en/topic/digital-and-ai/digital-public-infrastructure-and-services) describes shared identity, interoperable payment and data exchange foundations across services. | Reuse portable CORE contracts. Keep Portal staff, customer and institution identities separate. Test replacement of one adapter without moving its grants or rewriting its consumers. |
| C02 · Intelligence and execution | [Foundry agent identities](https://learn.microsoft.com/en-us/azure/foundry/agents/concepts/agent-identity) cover identity scope and RBAC, including legacy shared identities. [Agent Service](https://learn.microsoft.com/en-us/azure/foundry/agents/overview) connects tools, tracing and evaluation. | Agent identities and traces are established. Compare the actual ICV lease, reviewed inputs and commit-time permission checks before adding infrastructure. A provider response cannot approve the work. |
| C03 · Trust and independent review | [Gaia-X trust architecture](https://docs.gaia-x.eu/technical-committee/architecture-document/latest/trust_framework_architecture/) separates conformity evidence and trusted issuers; [data transactions](https://docs.gaia-x.eu/technical-committee/architecture-document/latest/gaia-x_implementation_of_trusted_data_transactions/) address recipient entitlement. [SLSA provenance](https://slsa.dev/spec/v1.2/build-provenance) identifies the build platform and inputs; [in-toto](https://in-toto.io/) addresses supply-chain integrity. | Evaluate existing attestations for software artifacts. Keep artifact origin, operational correctness, independent assessment and authority to act as four different questions. A trusted builder can still build the wrong product. |
| C04 · Simulation and authoring | [Omniverse](https://www.nvidia.com/en-us/omniverse/) connects OpenUSD worlds, industrial twins and simulation. [OpenUSD](https://openusd.org/release/intro.html) composes scene descriptions and supports non-destructive overrides. | Evaluate USD for layered editing across tools. Preserve MAX revision and rights records outside interchangeable geometry. Require model and input replay before interpreting simulated results. |
| C05 · Runtime and spatial access | [Khronos glTF](https://www.khronos.org/gltf/) targets efficient runtime asset delivery. [WebXR draft](https://www.w3.org/TR/webxr/) addresses browser device access. The [Metaverse Standards Forum](https://metaverse-standards.org/) coordinates interoperability work including identity, twins and transactions. | Try glTF for delivery before a custom runtime format. Device permission, asset rights and product access remain separate. A forum topic does not establish a working connector. |
| C06 · Navigable institutions | [Second Life’s destinations](https://secondlife.com/destinations) include museums, universities and learning spaces. [Roblox places](https://create.roblox.com/docs/production/publishing/publish-games-and-places) support cloud publication under a creator account. | A map of institutions is established precedent. Test whether a location resolves to a permitted action on an authoritative institutional record, including after access changes. |
| C07 · Creation and economic participation | Roblox connects [publishing](https://create.roblox.com/docs/production/publishing/publish-games-and-places), [discovery](https://create.roblox.com/docs/discovery) and [monetisation](https://create.roblox.com/docs/production/monetization) including paid privileges. [Dynamics 365 Commerce](https://learn.microsoft.com/en-us/dynamics365/commerce/dev-itpro/commerce-architecture) centralises channel logic in a headless engine. | Compare end-to-end fulfilment. Separate GEOS analysis, catalogue visibility, order authority, payment evidence and delivery. Test cancellation or dispute as well as successful fulfilment. |
| C08 · Production and infrastructure | [NIST’s digital thread research](https://www.nist.gov/programs-projects/digital-thread-smart-manufacturing) investigates lifecycle information and feedback to design. [AWS Account Factory](https://docs.aws.amazon.com/controltower/latest/userguide/account-factory.html) provisions governed member accounts in a landing zone. | Reuse provisioning and artifact evidence where applicable. Cloud accounts do not establish enterprise formation; software builds do not prove physical manufacturing or planetary connectivity. |
| C09 · Institutional learning | [1EdTech LTI](https://www.1edtech.org/standards/lti) connects learning platforms to external tools and content with defined launch security. | Compare a scoped course launch before building a proprietary education bridge. The institution retains enrolment, assessment, archive and credential authority. |
| C10 · Ecosystem instantiation | [World Bank G2Px](https://www.worldbank.org/en/programs/g2px) documents service delivery through digitised payments; [UN DPI safeguards](https://www.dpi-safeguards.org/) cover societal and individual risk. Compare with C07–09 for business and training components. | A reusable workflow has precedents. The harder proposition is ongoing operation across independent participants, with withdrawal and recovery. A generated plan or configured account is insufficient. |

## Current implementation evidence

Basis: Portal base `a7ad108d25235515340f1d0304d4ee1dca31ab8f` plus the private WP002 working tree. Follow the [WP002 continuation](MAX-VIRTUAL-COMPLETE-BUILD-WP002.md) for the branch restriction and previous 34-test result. **Local** denotes prior fixture evidence; **source** denotes reviewed code or documentation; **adjacent** denotes another revision or repository. None means hosted qualification.

```mermaid
flowchart LR
  A[Signed-in Governor] --> M[MII named command]
  M --> W[Workspace registered check]
  W --> G{Local Architect gate}
  G -->|allowed| S[Schema metadata only]
  G -->|denied| B[Blocked check]
  M --> P[World Lab command]
  P -->|local and prerequisites pass| F[Fictional proof world]
  S --> R[Actor-scoped MII receipt]
  B --> R
  F --> R
  E[Private editor] --> V[Virtual API and membership checks]
  V --> D[Revisions, components and checkpoints]
```

The editor operates through its own API. The Workspace command checks storage structure; only the separate proof path can create a fictional World Lab record here. A receipt is a record of an observation. It cannot launch, restore or authorize the editor.

## Implementation gap register

Gap means the cited evidence stops short of the stated outcome. **PARTIAL** identifies an existing subset, **BLOCKED** a missing prerequisite for the proposed test. These are integration findings, not changes to product scores. Responsible scopes below route evidence back to existing owners.

| ID | Scope and status | Verified baseline and limit | Next evidence required |
|---|---|---|---|
| C01 | CORE / Portal-OS / Sovereign · PARTIAL | Source: [CORE](../../max-core/README.md), [proposed foundation boundaries](MAX-SHARED-FOUNDATION-ADR.md). Local [Virtual access](../../apps/worker/src/virtual.ts) uses named staff authority. No portable ecosystem grant proven. | Swap a test adapter; preserve contract versions and resource IDs. Reject foreign principals and expired grants on both paths. |
| C02 | BEEMAX / ICVs · PARTIAL | Source: [gateway](../../apps/worker/src/project-icv-gateway.ts), [execution fences](security/MAX-ICV-EXECUTION-AUTHORITY.md), [disabled-by-default executor](../engineering/PROJECT_ICV_EXECUTOR.md). The [MII inventory](../../icvs/mii-space-execution.ts) limits Workspace to a registered check. OSIVAI UNKNOWN. | Trace proposal → assigned step → reviewed result. Revoke the original session during execution and prove no late commit, fallback dispatch or duplicate charge. |
| C03 | REALITY / Governor · BLOCKED | Source: [proposed authority ADR](MAX-GOVERNANCE-AUTHORITY-ADR.md), [receipt persistence](../../apps/worker/src/mii-lifecycle.ts). Portal Governor role and local audit do not establish independent custody or ratified ecosystem grants. | Identify authorised assessor, separate custody, trusted issuers and approved rubric. Independently reproduce the claim. Reject self-review, substituted artifacts, stale decisions and unauthorized scope. |
| C04 | SIM / VIRTUAL / CANVAS · PARTIAL | Source: [simulation provenance](../../max-core/docs/Provenance.md) describes in-memory replay. Local [editor record](MAX-VIRTUAL-COMPLETE-BUILD-WP002.md) covers OBJ geometry, recovery and D1, not layered composition or durable simulation receipts. | Round-trip a licensed, layered scene through two tools. Compare units, axes, hierarchy, material references and provenance. Report any loss. Replay pinned model inputs after restart. |
| C05 | AR / VIRTUAL · BLOCKED | Source: [mesh parser](../../src/virtual-mesh.ts), [interface inventory](ux/MAX-ECOSYSTEM-INTERFACE-INVENTORY.md). Browser geometry does not establish AR tracking or permission handling. | Test known-good and unsupported assets, external references, size bounds and device permission refusal. Record browser, hardware, latency and fallback. Keep unsupported entry disabled. |
| C06 | WORLD / GAMES / CHESS · PARTIAL | Adjacent [Globe branch](https://github.com/openportalmax/max-portal1/blob/73b45217fe53663e65131859391fca6ed9320508/docs/engineering/LIVING_DIGITAL_GLOBE.md) describes public districts and chess fragments. Local [private directory](../../apps/pages/src/virtual/Directory.tsx) groups accessible worlds. No common institutional action demonstrated. | Resolve an allowed destination ID to an owner-checked operation. Repeat after membership removal. No staff token in a public link, no hidden record disclosure, no mutation on denial. |
| C07 | GEOS / Supply / Demand / Commerce / Marketplace / Finance / Distribution · PARTIAL | Source: [GEOS](MAX_GEOS.md), [supply](../../icvs/mmos/supply.ts), [exceptions](../../apps/worker/src/commerce-exceptions.ts), [delivery](../../apps/worker/src/marketplace-downloads.ts) and [finance](../../icvs/mmos/finance.ts) are scoped slices. Synthetic demand does not prove a sale. | In an authorized isolated fixture, trace one offer, order, payment reference and entitlement through retry, cancellation and reconciliation. Zero real funds, duplicate grants or public listings. |
| C08 | Factory / Internet · PARTIAL | Source: [factory execution controls](security/MAX-ICV-EXECUTION-AUTHORITY.md); adjacent Factory and Planetary evidence in [recovery ledger](MAX-COMPLETION-REGISTER.md#recovery-ledger). No network-wide operational proof. | Deliver one versioned artifact to an approved private consumer, interrupt transport and recover once. Verify origin, recipient, rollback and independent reproduction. |
| C09 | Institute / JAS / LEXICON · BLOCKED | Source: [Institute command plane](max-institute-command-plane.md); adjacent [JAS execution matrix](https://github.com/openportalmax/JURREAUISM-ART-FACTS-STUDIO-SCHOOL-JAS-./blob/363817d80c9f1798eba9a555d4f4e1361ef45a09/docs/JAS-MASTER-004-FULL-BUILD-OUT-EXECUTION-MATRIX.md). The 90 package IDs do not supply the missing authoritative layer mapping or language service. | Obtain applicable layer/package IDs, approved Q5/Q5+ rubric and term authority. Verify scoped enrolment, permitted archive reuse, withdrawal and isolation between institutions. Apply Layer 02 holds only to actual dependents. |
| C10 | Creators / Media / Sports / MY GM JOURNEY / QGA · BLOCKED | [Portfolio evidence](MAX-COMPLETION-REGISTER.md#initial-portfolio) distinguishes showcase, media projects, sports data, synthetic Journey and research adjacency. No qualified enterprise or career bundle established. | Identify an authorized operator and minimum bundle. Trace source rights, role assignment, commissioned work, delivery, return and offboarding. Treat research and career outcomes as unverified until separately evidenced. |

**Globe vocabulary decision pending (C06).** The adjacent contract uses country for host platform and city for active district. The broader vision uses country for institution or major system and city for product or service. Preserve existing IDs. Require explicit mapping of domain, host, institution, product, structure and operation before linking them. Model networks and satellites as interface and integration references; atmosphere describes orchestration. No geographic parent grants permission to its children.

## Proposed falsification test

One possible private benchmark for the existing WPs: a synthetic institution commissions a licensed exhibition asset. This diagram describes a test, not a deployed route or replacement architecture. Use a non-held fixture until any JAS dependency is authorized.

```mermaid
sequenceDiagram
  participant U as Private operator
  participant P as Portal and BEEMAX
  participant G as Governance authority
  participant O as Product owner API
  participant I as Assigned ICV
  participant R as Independent assessor
  U->>P: Select institution and proposed operation
  P->>G: Request scoped decision where required
  G-->>O: Decision bound to scope and candidate
  O->>O: Check local rights and current membership
  O->>I: Assign bounded work with reviewed inputs
  I-->>O: Draft and provenance
  O->>O: Recheck rights before committing revision
  O-->>U: Return durable revision reference
  O-->>R: Submit evidence to independent custody
  R->>R: Reproduce result and test denials
  R-->>G: Assessment only
```

1. **Control:** use the same licensed fixture and actors with direct product APIs. Record which steps require manual reconciliation. Compare the governed route against this baseline, including elapsed time, manual handoffs and evidence completeness. A more convenient launch alone supports a usability claim.
2. **Success:** record candidate digest, environment, versions, pseudonymous actor, scope, decision reference, assignment, operation key, rights reference, result digest and timestamps. Reopen in a fresh session; verify the same revision and rights. Exercise private delivery using synthetic entitlements only where separately approved.
3. **Failure:** revoke membership before commit, interrupt after acknowledgement, retry, substitute a different artifact and withdraw review. Require all forbidden effects denied, one durable effect per accepted operation, no lost acknowledged state and complete linkage for every observed effect. Stop at any missing adapter; a mock cannot qualify its provider.
4. **Independence:** a separate assessor must obtain the pinned inputs, reproduce the result, identify missing or conflicting records and return a verifiable scoped finding. Retain failures and dissent. Governor decisions, local owner permission, Architect acceptance and release remain distinct.
5. **Disconfirm:** if direct integrations or a comparator stack achieve the same outcomes under equivalent controls, describe MAX as an implementation or integration advantage. If MAX cannot preserve those controls, withdraw the end-to-end capability claim. A successful run demonstrates the tested combination only.

## Decision for the programme

**Documented:** MAX has its own command contracts, mappings and product workflows. **Established precedents:** agent identity, composition, institutional destinations, creator payments, governed provisioning and provenance. **Differentiation hypothesis:** transferable evidence with independently enforceable limits throughout a recoverable institutional operation. **Unverified:** complete operation, comparative superiority and historical priority.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:698e0ef1520d2f2ab33184e8b17b7e0d3c2ae44de54bf852b042a93a6655facf -->

Use [adaptive modernization](MAX-ADAPTIVE-MODERNIZATION.md) at benchmark and integration review. Record the comparator version, reuse or rejection rationale, conformance fixture, owner, evidence and residual differences in the existing product scorecard. Start with C06 and C03: a permitted destination and an independently reviewable outcome. Keep other eligible work moving. No service activation, authority change, external delivery or public release follows from this study.

## Engineering accountability

**27 December 2026 · Register PASS for traceability.** Join by ID to the comparison above for precedents, owning products, recovered source, limits and acceptance tests. These are existing WP references for the indicated subset, not transfers of authority. Where only an adjacent package exists, the unassigned portion stays BLOCKED until its owner confirms coverage. Review roles describe required independent authority, not appointments. REALITY means an authorized independent MAX-REALITY assessor; an implementer cannot fill that role for their own work.

**Impact:** A = first Academy offer; B = private institution benchmark; Public = release of the affected capability. Required means only the named dependency blocks that outcome. Conditional means only if the candidate actually consumes it. No means no dependency for this scope. Public remains NO-GO even if all applicable rows pass.

| Gap | Existing WP and accountability limit | Missing effect to demonstrate | Independent verification | A | B | Public |
|---|---|---|---|---|---|---|
| C01 | [Foundation WP-F02](MAX-FOUNDATION-WP-F02-REPORT.md) contracts; [Virtual WP002](MAX-VIRTUAL-COMPLETE-BUILD-WP002.md) entry | Correct subject and institution across owner checks without inherited grants | REALITY with independent identity reviewer | Conditional: shared identity only | Required: identity and scope | Required: protected access |
| C02 | [ICV execution authority WP003](security/MAX-ICV-EXECUTION-AUTHORITY.md) | Revoke original authority during an assigned job without a late effect | REALITY with execution reviewer | No | Required: bounded dispatch | Conditional: agent flow |
| C03 | [Virtual WP002](MAX-VIRTUAL-COMPLETE-BUILD-WP002.md) evidence handoff; assessor appointment outside WP | Separately controlled evidence, assessment and decision bound to one result | REALITY; independent governance auditor checks decision enforcement | No: own commercial review applies | Required: review and decision | Required: applicable independent sign-off |
| C04 | Virtual WP002 editor and recovery; SIM and CANVAS extension unassigned | Durable artifact and scene identity after restart; separately test layered interchange | REALITY with asset reviewer | No | Required: recovery only | Conditional: scene or simulation claims |
| C05 | Virtual WP002 import boundary; AR device WP unconfirmed | Supported device access and safe fallback | Independent device lab and REALITY | No | No: desktop path | Conditional: AR or exchange |
| C06 | [Living Digital Globe WP001-R1](https://github.com/openportalmax/max-portal1/blob/73b45217fe53663e65131859391fca6ed9320508/docs/engineering/LIVING_DIGITAL_GLOBE.md) and Virtual WP002 | A private destination invokes an institution-owned action after a fresh check | REALITY with institutional access reviewer | No | Required: entry and commission | Required: linked operations |
| C07 | [MAX-REVENUE-WP003](../../icvs/mii-readiness.ts) and [MII Marketplace intake](../../icvs/mii-marketplace.ts) | Authentic offer, entitlement, fulfilment and reconciliation evidence | Nine WP003 gate reviewers; Finance reconciliation reviewer | Required: offer chain only | No: no sale | Required: commercial offering |
| C08 | [ICV execution authority WP003](security/MAX-ICV-EXECUTION-AUTHORITY.md) Factory handoff; network build unassigned | One proven artifact through interrupted private delivery | REALITY with independent Factory QA | Required: Academy Factory record only | Required: production and delivery | Required: distributed artifact |
| C09 | [JAS-MASTER-004](https://github.com/openportalmax/JURREAUISM-ART-FACTS-STUDIO-SCHOOL-JAS-./blob/363817d80c9f1798eba9a555d4f4e1361ef45a09/docs/JAS-MASTER-004-FULL-BUILD-OUT-EXECUTION-MATRIX.md) trace; Virtual WP002 institution fixture | Independently enforced institutional membership and withdrawal | REALITY plus JAS-designated reviewer for JAS scope | No | Required: institution rules only | Conditional: institution features |
| C10 | [MAX-MII-WP001](../catalogue/MAX-MII-WP001.md) catalogue only; Virtual WP002 private example; full bundle unassigned | Repeatable commission, delivery, return and offboarding across owners | REALITY with independent receiving institution | No | Required: one journey only | Conditional: bundle claims |

## Private continuity benchmark

**Integrated run BLOCKED.** Use the exhibition example above. Pin the authorized private host, candidate, rights-cleared input, institution, operator, denied control subject, expected output and allowed capabilities before starting. An institution fixture needs its own enforced membership rules. A Portal login alone is insufficient. Exercise actual approved adapters; label simulations and keep missing operations unavailable.

Enter through Virtual and World, authenticate locally at the institution, commission the asset and have BEEMAX select the permitted ICV. The product or Factory executes the authorized scope and saves the result. Interrupt and reopen before independent assessment. MAX-REALITY submits its finding; MAX-GOVERNOR decides the applicable next action. Test withdrawal and failure at each relevant transition. The earlier diagram's initial decision is permission to start, never advance approval of the output.

| Gate | Gaps | Pass condition on the pinned run | Required observation |
|---|---|---|---|
| Identity | C01 C06 C09 | One correct participant–institution binding; wrong institution and unrelated subject both denied | Paired subject, institution and session references |
| Authority | C01 C02 C06 | Each owner records a local check; zero out-of-scope reads or writes across all denial cases | Owner decisions, scopes and policy versions |
| Orchestration | C02 | BEEMAX selects only the approved capability and assignment; zero dispatches when unavailable or unauthorized | Proposal, capability version, lease reference and dispatch count |
| Execution | C08 C10 | Exactly one accepted commission produces one expected result; replay adds zero effects | Job, product, operation key and result reference |
| Provenance | C03 C08 | Every effect links its input, output, actor, rights and decision; substitution rejected | Digests, versioned manifest and ordered custody events |
| Persistence | C04 C08 C10 | After acknowledgement and restart, recover the identical result ID, revision, digest, owner, institution and prior history; zero lost saves | Before and after snapshots plus fresh authorization |
| Revocation | C01 C02 C09 | Revoke before commit and again in a separate case after save. Zero late commits or newly unauthorized retrievals; audit retained | Revocation timestamps, denied attempts and unchanged committed record |
| Failure recovery | C02 C04 C08 | Interrupt before commit and after commit before reply. Same key yields one durable result or an explicit terminal failure with zero effects. Unknown outcome stays held until reconciled | Attempts, reconciliation and terminal disposition |
| Independent review | C03 | Independent MAX-REALITY custodian reproduces the result from pinned evidence; self-review and altered evidence rejected | Assessor authority, custody reference, rubric, finding and exceptions |
| Governance | C03 C10 | Enforce an authorized scoped decision once. Denied, absent, expired, withdrawn and wrong-version decisions yield zero effects | MAX-GOVERNOR decision, subject, artifact, scope, validity and owner enforcement receipt |

**Recovery invariant:** reauthenticate with a new session, compare the historical record through the original commit, then append the recovery event. Never restore old permissions from a checkpoint. If revoked, an authorized independent custodian verifies preservation without returning the artifact to the former member.

Use one correlation ID with distinct case and attempt IDs. Record candidate, environment, observer, time, expected and observed counts, evidence references, status and unresolved exceptions per gate. Keep secrets and raw personal data out of the register. Require 10/10 on one candidate, zero unexplained effects or missing evidence, and a separate independent finding. A blocked gate is not a pass. A production or public decision is outside this run.

Before extending provenance, compare existing Factory receipts with in-toto step evidence and SLSA build provenance (C03). Check that inputs, responsible actors and outputs survive each handoff and that a changed input invalidates the claimed result. Apply the NIST digital thread comparison (C08) by tracing a corrected artifact back to its design revision and forward to the receiver. Record unsupported fields and loss on round-trip before deciding whether an adapter is needed.

<!-- /coderabbit-ai-generated:v1 -->
