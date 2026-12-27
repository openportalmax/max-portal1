<!-- coderabbit-ai-generated:v1 -->

# MAX global legacy recovery and adaptive modernization

**Authority:** THE ARCHITECT. **Scope:** All MAX projects, domains, products, systems, portals, repositories, services, applications and infrastructure.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:883a496893c26d3e0bb5df2a734ad7b9a9f7cc3fdce83d5597865fa8a0b60d3f -->

**Registered name:** Legacy Recovery & Adaptive Modernization WP. **Type:** Global coordinating WP beneath the [MAX Global Complete-Build Programme](MAX-GLOBAL-COMPLETE-PRODUCT-BUILD-OUT.md#governing-hierarchy). [Register entry](MAX-COMPLETION-REGISTER.md#global-coordination-work-packages).

This WP governs the recovery, modernization, migration and replacement process for legacy assets. It records dispositions, dependencies, sequencing, transition conditions and evidence for the responsible delivery WPs. Each product, infrastructure, architecture, integration or qualification WP retains its own owner, implementation, deliverables, gate criteria and recorded status. JAS remains the authority for applicable architecture and qualification methodology. Independent verification is mandatory.

Existing WPs continue in their actual state. Keep their identifiers, prior implementation and acceptance artifacts, and avoid restarting completed work or holding unaffected packages. Refer any proposed reconciliation, consolidation, replacement or closure to the affected owners and authorized decision-maker under the programme's binding rules. The register may record a decision once evidenced; this WP does not itself approve implementation completion, cutover, acceptance or release.

Historical portals and environments are sources of functionality, data and evidence. Keep the value and required guarantees. Reuse or change the implementation according to the current product's purpose and authority.

<!-- /coderabbit-ai-generated:v1 -->

## Required asset assessment

Assign a stable asset ID for each component, route, API, package, dataset, binding, workflow, interface or infrastructure unit that can have a distinct treatment. Group assets only where their ownership, dependencies and verification scope are the same. Record the following in the product work package and link it from the [completion register](MAX-COMPLETION-REGISTER.md).

| Assessment field | Required record |
|---|---|
| Origin and purpose | Repository, ref/commit, path or inventory ID, documented purpose, authoritative owner/custodian, applicable rights and restrictions. Distinguish historical authorship, current ownership and approval authority. |
| Observed status | Current implementation, known operator and journeys, actual environment and dated evidence. Distinguish source evidence, fixture verification, witnessed operation and independent qualification. Record missing sources and unresolved claims. |
| Continuing value | Reusable rules, contracts, behavior, accessibility and tests. List necessary records, identifiers, provenance, retention, audit trail and restore requirements. |
| Consumers and boundaries | Upstream and downstream packages, API versions, data placement, Portal/runtime and infrastructure dependencies. Capture authentication, scopes, authority, permissions and obligations across the boundary. |
| Experience and architecture | Current and intended users and workflows; applicable MAX UX and architecture contract. Record JAS 15-layer and 90-package IDs and relevance where applicable, or missing evidence. Do not infer a mapping or promote an internal review to a qualification. |
| Decision and destination | Explicit treatments, rationale, authoritative destination, owner and order of work, compatibility/transition window, cutover triggers, rollback owner and conditions. Each decision applies to a named component, so preservation of records can coexist with replacement of its UI. |
| Verification | Candidate version, environment, success and failure criteria, integrity and recovery evidence, affected test selection, independent review and actual result. Keep treatment decisions distinct from their execution status. |

## Treatments

| Treatment | Application and acceptance |
|---|---|
| **PRESERVE** | Retain records, behavior, provenance or evidence in a named custody location. Verify readability, access, integrity and restoration as appropriate. |
| **MODERNIZE** | Update the affected component in place against current contracts and UX; prove required behavior remains or record approved differences. |
| **MIGRATE** | Transfer scope to the authoritative destination with validated mapping, source lineage, consumer handover and restoration evidence. |
| **CONSOLIDATE** | Choose one authoritative implementation or interface after comparing duplicates, ownership and usage. Retain required unique behavior and records before removing redundant paths. |
| **REPLACE** | Substitute an obsolete interface, package or implementation after qualifying the replacement against required journeys and consumers. |
| **RECONNECT** | Restore or add a verified connection through approved, scoped contracts. Test both directions as applicable and exercise absence, denial and failure. |
| **CONTINUE** | Build from the verified baseline; close only identified gaps and preserve valid evidence for unchanged inputs. |
| **ISOLATE** | Contain unverified, sensitive or distinct-authority scope behind its own data, session or environment boundary. Keep unavailable functions disabled. Verify non-disclosure and fail-closed behavior. |
| **RETIRE** | Disable or remove a superseded path only after approved decommission criteria, consumer migration and proof of recoverable retention. Destroying data requires its own authorization. |

Authority changes, access widening, new infrastructure use and changes to documented guarantees require the relevant approval. Record the existing contract, the concrete difference and the compatibility effect first. Preserve required transitions while the replacement is being verified.

## Portal transformation sequence

1. **Recover and pin.** Map the historical surface to its product logic, authoritative records, audits, callers, dependencies and UX. Identify current writers, roles, repeated requests and rollback requirements. Include deep links, receipts, integrations and scheduled jobs where present.
2. **Choose ownership.** Route capabilities into their current authoritative product or system. Keep Portal-OS1 identity, governance, roles, audit and runtime concerns in Portal where they belong. Preserve MAX-SOVEREIGN and independent product authority. Apply the [data ownership ADR](MAX-DATA-OWNERSHIP-ADR.md) and [portable design contract](ux/MAX-PORTABLE-DESIGN-CONTRACT.md); shared conventions do not require every product to adopt the historical Portal shell.
3. **Transform the smallest viable slice.** Define contract parity or the approved departure and the transition arrangement: retain a bounded route or supported read path, use a versioned adapter, or keep distinct stores when semantics differ. Set a writer boundary and define what happens to concurrent and retried writes. Never promote source records into a wider role or audience.
4. **Rehearse on an isolated copy.** Compare counts and identity/ownership, relationships, required values, revisions, provenance and audit continuity. Exercise omissions, conflicts, retries, unauthorized reads/writes, consumer compatibility and interrupted migration. Rehearse rollback using the [rollback plan](readiness/MAX-OPERATIONAL-ROLLBACK-PLAN.md); rolling back application code does not roll back durable writes.
5. **Verify cutover before retiring dependencies.** Witness the intended operator journey, monitor declared consumers and transition paths, prove target isolation and integrity, and obtain the scoped independent qualification and owner disposition. Record the exact candidate, environment, sign-off, and restoration window. Keep source and transition arrangements available until criteria pass.
6. **Reuse validation evidence deliberately.** Reuse prior passes only for equivalent inputs, environment and scope. Test changed components, their affected contracts, data, dependencies and consumers, and required gates. Do not rerun unrelated green suites. Never treat verification of a local fixture as proof of a hosted migration.

**Release boundary:** Internal transformation does not authorize public release, production change, customer access or live commercial activation. A treatment assignment does not establish migration, modernization, restoration, retirement or operation. Report completion only after the applicable implementation, integration, integrity, security, operational and independent checks.

**First assessment:** [Portal transformation, MAX VIRTUAL WP001](recovery/MAX-PORTAL-TRANSFORMATION-WP001.md).
