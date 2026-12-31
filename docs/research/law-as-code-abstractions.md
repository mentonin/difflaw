# Research: Law as code, legal ontologies, and legal-document versioning for difflaw

Research supporting ticket 02 (core domain vocabulary and object model),
question Q1.
Accessed 2026-12-29.
Companion to the ticket 01 note on legal-document standards (Akoma Ntoso, ELI,
USLM, LexML, legislation.gov.uk); this note concentrates on peer-reviewed
research and official white papers/reports, using the standards where they
provide primary evidence for a point.
Inline author–year references point to the full primary-source list in section
6, with URLs/DOIs and, where useful, section numbers.

## 1. Scope and sources reviewed

The question asks what research and white papers on "law as code", "rules as
code", "code as law", computational law, legal ontologies, and legal-document
versioning say about core abstractions for a legal-system-independent model.
The proposed layered model was assessed against five alternative baselines:

- single-document snapshots;
- per-provision validity periods;
- event-sourced amendment histories;
- FRBR-style work/expression models;
- rule-as-code / executable-law models.

Sources were selected for primacy and traced back to the organisation or
authors that own the claim: peer-reviewed journals, conference proceedings and
book chapters; official standards bodies (OASIS, IFLA); and official government
or intergovernmental reports (OECD, New Zealand Government, New Zealand
Parliamentary Counsel Office, European Publications Office, IFLA).
Secondary blog summaries and vendor marketing were not used as evidence.
Where a practitioner article is cited (Fowler's Event Sourcing), it is used only
for the original definition of a pattern and is labelled as such.

Two limits of the evidence base matter:

1. Legal-informatics research on versioning and ontologies consists mainly of
   conceptual models, reference architectures, standards and case studies; there
   is little controlled empirical comparison of modelling alternatives.
   The strongest empirical material concerns failures and operational
   constraints: automated consolidation accuracy (Etcheverry et al., 2024),
   event-sourcing evolution costs (Overeem et al., 2021), the scale of
   amendments (Cross, 2025), and qualitative studies of Rules as Code pilots
   (Burdon et al., 2024; New Zealand Government, 2018).
2. "Law as code" is an overloaded label. The literature distinguishes at least
   three different things: open machine-readable publication of legislation,
   modelling legislation so its logic can be checked (often while drafting),
   and making code authoritative or executable as law. Conflating them is a
   recurring source of error (OECD, 2020, Boxes 2.1–2.2 and "RaC isn't…";
   Waddington, 2021; Wong, 2020; Barraclough, Fraser & Barnes, 2021).

## 2. What each relevant body of work contributes

### 2.1 Rules as Code and machine-consumable legislation

**OECD, *Cracking the Code* (Mohun & Roberts, 2020).**
This is a widely cited policy definition of Rules as Code (RaC).
It proposes that governments create an *official* machine-consumable version of
some rules, produced alongside and complementing the human-readable version,
so that computer systems can understand and action them consistently
(Forward; abstract). The report is explicit about the distinction that matters
for difflaw: **machine-readable** information is structured for processing
without loss of semantic meaning, whereas **machine-consumable** rules are in a
code or code-like form that software can understand and act on (Box 2.2).
The report is also careful about limits. RaC is not just publishing existing
rules digitally, is not an end-to-end automatic conversion of prose, and is not
about replacing judges, law or human discretion ("Something different: RaC
isn't…"). Its dimensions include new vs existing rules, contested technology
choice, sharing, data, scaling, capability, governance and legal implications;
and it frames legal lacunae such as liability for drafting errors and misuse
(Section 6). Its proposed principles are transparency, traceability,
accountability, appropriateness and appealability, availability and
interoperability, and security; traceability is defined as the coded rules
isomorphically reflecting the original rules so they can be audited
(Section 8). Box 2.1 records Wong's seven levels of digitisation, from
non-digital to "universal adoption", and Box 2.4 summarises New Zealand's
Better Rules discovery: concept models, decision models and rule statements
as a shared blueprint for legislation, pseudocode and code.

**New Zealand Better Rules Discovery Report (New Zealand Government, 2018).**
The report defines "machine consumable" as having rules in code or code-like
form that software can understand and interact with (e.g. a calculation or
eligibility criteria). Its method builds concept models, decision models and
flow models, then produces rule statements, human-readable legislation and
software code from them. It introduces three qualifications directly relevant
to any modelling exercise: (1) not all legislation is suitable for machine
consumption (some legislation has a one-off consequence such as establishing a
statutory entity); (2) common frameworks and models are useful blueprints
without requiring the rules to be translated again; and (3) the modelling
process is cross-disciplinary and can improve the rules themselves. Its "areas
to investigate further" include what knowledge assets should be authoritative,
and the challenges of a government-wide ontology (terms can be used differently
and are hard to agree on). The report is a discovery report, not a controlled
evaluation, so its findings are directional rather than measured.

**Waddington (2021), a legislative drafter's account.**
Waddington describes Rules as Code as the practice of *encoding (or just
marking up) legislation while it is being drafted*, so that the resulting
logic can be "read" and checked by a computer, improving how legislation is
produced and made available digitally. He argues that this conception is
narrower than its critics sometimes assume and does not remove key interpretive
functions. For difflaw this supports separating machine-readable mark-up and
structural modelling from executable legal semantics.

**Wong (2020), seven levels of digitisation.**
Wong's report provides a vocabulary for avoiding category errors: digital
publication of text is not the same as declarative rules with a separate rules
engine, ontologies, natural-language generation of "digital twins", or tooling
automation (see also OECD, 2020, Box 2.1). Wong explicitly scopes the report to
"relatively black-and-white legislative acts and secondary regulations", not
fuzzy judge-made principles.

**Empirical and critical studies of coding law.**
Burdon et al. (2024) encoded an Australian Commonwealth statute and associated
regulatory guidance into a defeasible deontic logic and found that coding
required repeated interpretive choices: ambiguous provisions could not be
encoded without first deciding what they meant, and different computational,
legal and regulatory "mindsets" produced different aligned interpretive
approaches. They argue that a sole focus on literal or "isomorphic" translation
is not a suitable account of legal coding and that interpretive choices should
be explicitly recorded. Catala (Merigoux, Chataing & Protzenko, 2021) is a
programming language designed for "computational law or sometimes rules as
code": situations where entities are well-defined and human appreciation,
judgement or interpretation are not generally expected (Section 2). Catala
supports the general-case/exception structure of statutes through prioritized
default logic and scopes, aims for a one-to-one correspondence between a legal
paragraph and its translation, and proves its core compiler correct; even so,
the authors report uncovering a bug in an official implementation of French
benefits during formalization (abstract; Section 2; evaluation). Catala is
therefore both an existence proof for careful executable modelling in a narrow
domain and evidence that executable models are interpretations requiring
verification, not substitutes for the authoritative text.

LegalRuleML (Palmirani et al., 2011; Athan et al., 2013; OASIS, 2021) is the standards effort to
represent legal norms in rule form. Its design features are instructive even
though difflaw is not building a rule language: one-to-one correspondence
between formal rules and natural-language units (so a general rule and a
separately stated exception should not be merged); reification of rules with
jurisdiction, authority, temporal properties and normative effects; defeasible
reasoning; rule validity and retroactivity (annulment ex tunc versus
abrogation ex nunc); and multiple temporal points (enactment, efficacy,
applicability, and time-relative conditions inside a rule) (Section 2). These
are legal-modelling concerns that a textual model must at least be able to
reference or defer, not silently conflate.

### 2.2 Code as law, computational law, and rule-of-law critique

**Lessig (1999) and "code is law".**
Lessig's claim is descriptive and architectural: in cyberspace, software and
hardware architecture regulate behaviour like law, so "code is law" (Chapter
1). It is not the claim that legislation should be written as executable code
or that code has legal authority. Using the phrase as if it meant "law is
code" reverses the argument. Difflaw should avoid the phrase "law as code" for
its own model and describe its object as legal text and textual change.

**Computational law (Love & Genesereth, 2005).**
Computational law is an approach to automated legal reasoning over semantically
rich laws, regulations, contracts and business rules in electronically
mediated transactions. It presupposes formal representations and grounded
rulesets; it is not a model of the authoritative enacted text or its version
history. The paper is useful for bounding the term: computational law belongs
to a different layer of work than legal-document publication and diffing.

**Critical assessments.**
Deakin and Markou's collection (2020) challenges uncritical accounts of
computable law, asking what computability means for the autonomy, authority and
legitimacy of legal systems and warning about path-dependent replacement of
human legal authority. Zalnieriute, Moses and Williams (2019) examine
pre-programmed rules and predictive inferencing against three widely accepted
rule-of-law values—transparency and accountability, predictability and
consistency, and equality before the law—and conclude that automation can both
enhance and detract from them. Cobbe (2019) analyses how English administrative
law and judicial review should approach automated public-sector decision-making,
identifying legal accountability and review questions that arise once decisions
are embedded in software. Kennedy (2024) adds a sharper Rules-as-Code critique:
parallel drafting of legislation and code risks ossification, mis-translation
and separation-of-powers problems; the Australian *Pintarich* case illustrates
the inadequacy of conventional judicial review for automated decision-making;
and mitigations include transparency, "literate pair programming" between
lawyers and developers, broader judicial review of system design, and greater
cross-disciplinary awareness. Barraclough, Fraser and Barnes (2021), in a
New Zealand Law Foundation report, argue that legislation should not be enacted
in code or given code-derived authority: natural-language drafting and judicial
interpretation are part of the constitutional allocation of power, ambiguity can
be intentional, and translation or revision changes meaning and effect.
Importantly, the report still distinguishes useful "non-authoritative
interpretation-as-code" and modelling from enacted law; its objection is to
collapsing the two. These sources do not establish that executable law is
always illegitimate; they establish that it is a separate, contestable layer
with governance and interpretation costs that difflaw's core should not absorb.

### 2.3 Legal ontologies and legal-document modelling

**LKIF Core (Hoekstra et al., 2007).**
LKIF Core is a legal core ontology developed in the ESTRELLA project for
translating and exchanging legal knowledge between legal knowledge systems.
It has top, intentional and legal layers, with concepts for agents, actions,
expressions, norms, qualifications, rights and obligations, and adopts Allen's
interval theory for time. The paper is about normative knowledge interchange
and formalisation, not legal-document versioning: it does not supply an
instrument/version/change model. Its lesson for difflaw is that a legal core
ontology is large, abstract and oriented to legal reasoning; it should not be
imported as a document model.

**Casellas (2011).**
Casellas's survey/engineering book summarises the classic characterisation of
law as a "pseudo-formalized" domain whose rules are often deliberately
ambiguous, contradictory and incomplete, involving multiple kinds of reasoning
and a constant state of change (Chapter 1). The book documents the value and
difficulty of legal ontology engineering. Applied to difflaw, it cautions
against treating legal text as a complete or unambiguous specification, while
supporting a modest structured vocabulary for provenance and change.

**A legal document ontology over CEN MetaLex (Palmirani, Cervone & Vitali,
2011).**
This work treats a legal resource as a multi-layer object: text, structure,
metadata (including document lifecycle history and identification), ontology
and legal knowledge representation (Section 10.1). It proposes LIDO and LMIF
on top of CEN MetaLex, drawing on FRBR, CIDOC CRM and LKIF; it notes a temporal
model expressed in URI naming conventions and document organisation that
permits versions, variants, plurality of versions and static/dynamic links.
Its structural model includes a `Basic_Unit`: the basic normative element with
a unique number, which is "the basic of the normative citations"
(Section 10.4.1). This is direct support for separating the text layer, the
structural/normative unit layer, and the lifecycle/temporal metadata layer—and
for distinguishing a provision's citation-facing identity from its text.

**Moving in the Time (Lima, Palmirani & Vitali, 2008).**
This paper applies FRBROO to an information ontology of legal resources and
adds the time dimension. It notes that existing FRBR-based legal projects were
mostly oriented to bibliographic organisation and to FRBR ER, without modelling
the peculiarities of law; its focus is the lifecycle of normative acts and the
gap between rule modelling and the structure of legal resources. This supports
using FRBR-style distinctions only as a starting point, with explicit legal
lifecycle and temporal concepts added.

### 2.4 Legal-document versioning, change management, and legal theory

**Palmirani (2011), "Legislative Change Management with Akoma-Ntoso".**
This chapter is the densest single source on the question. It distinguishes
three consolidation methods:

- **Direct method:** authoritative modificatory documents are applied to the
  original/basic working document to produce a consolidated version, following
  temporal order (e.g. *lex posterior derogat priori*). Palmirani notes its use
  for point-in-time versions after official publication, including in Brazil
  and Chile (§7.1.1.1).
- **Indirect/reverse method:** changes are applied as they happen and then
  inferred by removing them; the chapter lists failures such as hidden
  overlapping modifications, missed formatting changes, and relocations
  detected as insertions (§7.1.1.2).
- **Delta method:** two texts are compared to infer changes; it misreads
  relocated text as insertion and can miss or misread formatting such as
  indentation, which may affect normative interpretation, and depends on the
  precision of pre-existing XML markup (§7.1.1.3).

She concludes that legal XML has two main tasks and end-products: managing
changes (the modificatory document) and enabling versioning (the consolidation
result), calling them "two sides of the same coin" (§7.1.1). She then lists ten
characteristics for a system managing change and consolidation (§7.1.2):

1. event-driven tracking of the full sequence of modificatory events in both
   modifying and modified documents, with a temporal model for events and their
   priority/order;
2. self-containment (active/outbound and passive/inbound modification
   annotation);
3. temporal sequencing (including retroactive modifications and conflict
   rules);
4. transparency and traceability (annotating the modifications in each
   consolidated version, including human legal expertise);
5. separation of levels (content from objective/subjective metadata, so the
   same modificatory text can carry conflicting qualifications);
6. separation from presentation;
7. granularity down to paragraphs/fragments, not just articles or sections;
8. a validation network across normative references (detecting retroactivity,
   modification of modifications, repeal of repeal, suspension, postponed
   commencement);
9. completeness (all relevant legal sources considered); and
10. persistency (retroactive changes can invalidate the subsequent
    consolidation chain, requiring a fork of the version chain or
    reconsideration of every assertion).

Her modification taxonomy distinguishes textual, meaning, scope and temporal
modifications, and modifications of status and conferred powers
(§7.3.1). Her versioning anatomy identifies versions through FRBR-based naming
and an expression creation date, handles multiple simultaneous valid variants
(she gives the example of an annulled act treated as valid for adjudicated
cases and void for pending cases), and separates static dates (creation,
delivery/approval, entry into force, operation/applicability, process dates)
from dynamic intervals of start/end/duration (§7.4). Point-in-time correctness
also requires cross-reference consistency: in a 2008 document, a reference to
Article 3 of Law 14/2004 should resolve to that law's 2008 version (§7.1.2).

**Dynamic version generation (Martínez et al., 2003).**
Rather than storing every version, Martínez et al. model references and
modification relationships as typed links in a graph (using XLink), and generate
virtual rule versions on demand by traversing the graph and inferring
composition rules, while preserving the integrity of the library documents.
They observe that users otherwise manually extract and compose pieces of text
from amending documents to obtain a version. This is a direct research
precedent for distinguishing stored authoritative texts from derived versions
and for treating modification relationships as first-class links.

**Agora-Lex (Logghe, Van de Kerchove & Moens, 2000).**
An early Belgian project constructed a relational database model and prototype
for managing historical versions of federal legislation and recommended data
identification practices to harmonise access and exchange across federal
institutions. It is early evidence that historical version management requires
both an explicit version model and shared identifiers/metadata, and that
interinstitutional exchange is a design driver.

**Unified change management of regulation and formal representations (Szoke,
Forhecz & Strausz, 2012).**
This paper combines the FRBR framework with the direct method to manage changes
in both legislative documents and their formal representations, tracing
legislative changes into formal models and providing joint management of legal
text and formal representations (abstract; prototype and bank case study).
It is evidence that textual change and rule/formal-model change are related
but distinct layers, and that a change record can connect them.

**NLP and consolidation (Spinosa et al., 2009; Etcheverry et al., 2024).**
Spinosa et al. describe a metadata-oriented system for automatic consolidation
of Italian legislative texts intended to support editorial consolidation, using
XML-based metadata annotation and NLP extraction. Etcheverry et al. (2024)
report a generative-model pipeline for applying amendments to French
legislative text; on a difficult finance bill they report a success rate of
more than 63%, measured partly by word error, and note that larger generative
models can hallucinate or interpret text in complex consolidation cases
(§1, §4–§5). Together these studies show that automated consolidation is an
assistive editorial technology with non-trivial error rates, not an oracle for
authoritative legal text.

**The amended statute (Cross, 2025).**
Cross's empirical and doctrinal study of U.S. federal statutes identifies nearly
half a million amendments since the Founding and more than eight thousand per
year today; individual sections have undergone dozens or hundreds of amendments
(1291–1314). He argues that the "amended statute" is not well captured by the
traditional statute model: it is multitemporal rather than monotemporal,
temporally non-transparent, has policy decisions "dually submerged", is often
presented as unified and topically arranged text, and is arguably
nonauthoritative in codified form; the U.S. Code relegates history to editorial
annotations and omits temporary statutes (Table at 1296; 1321–1326). Courts, he
argues, routinely efface the amendatory dimension of the text (1294–1340).
This is strong legal-theory evidence that a present-tense consolidated snapshot
is not a sufficient representation of an amended legal instrument.

**New Zealand Parliamentary Counsel Office data report (Syncopate Lab, 2024).**
Prepared for the PCO, the report distinguishes the official version of
legislation from editorial metadata. It quotes s 79A of the Legislation Act
2019: machine-readable text/links/metadata inserted as an aid, records of
legislative history, and certain PCO-published information do not form part of
the text of the official version. It recommends granular hierarchical
identifiers (GHIs) precise enough to address individual provisions, table cells
or character strings; consistent version numbering and permanent URLs; event
data and change-log datasets so users can update local copies; and hash/checksum
integrity checks (Key observations; DR1–DR11). This is an official-domain
statement that stable granular identity, versioning, changelogs and the
official/editorial boundary are operational requirements, not abstract
niceties.

**Proposal and drafting-stage boundaries (ELI-DL; USLM; Akoma Ntoso).**
ELI-DL, a separate extension of ELI, models legislative projects from initial
proposal to final publication, legal activities during the project (readings,
opinions, signatures, votes), and project works: the documents created during
the project, including successive versions and proposed amendments, with
provision for describing their foreseen impact on existing legislation
(ELI-DL v3). USLM has `<bill>` and pre-enactment `<amendment>` document types
and uses `insert`/`delete` for pre-enactment changes rather than the actions
for modifying enacted law (USLM User Guide §6.2; USLM schema `ActionTypeEnum`),
while Akoma Ntoso likewise has bill and amendment document structures. This
supports modelling proposals as a separate lifecycle and treating foreseen
impact as proposal metadata rather than an enacted Legal change.

### 2.5 Bibliographic, temporal, and event-sourcing foundations

**IFLA Library Reference Model (IFLA, 2017/2024).**
LRM defines Work and Expression and notes that the exact criteria delimiting a
Work are not governed by the model: the model does not prescribe whether an
expression based on an existing expression is another expression of the same
Work or an Expression of a distinct Work, and is agnostic about different
community practices (e.g. whether translations are separate works). It states
that a revised or modified text produces a new Expression of the Work, while
minor changes such as spelling/punctuation corrections may be variations within
the same Expression; it also allows implementations to omit entities such as
Item. This supports using Work/Expression as a useful distinction while
recognising that the legal domain must define its own identity rules and add
legal lifecycle concepts.

**Allen (1983).**
Allen's interval algebra formalises qualitative relations among time intervals
(e.g. before, overlaps, meets). It is the foundation adopted by LKIF Core and
by legal temporal models such as Palmirani's start/end/duration; it supplies
vocabulary for reasoning about intervals rather than point dates.

**Temporal databases (Snodgrass & Ahn, 1986; Jensen et al., 1998; Jensen &
Snodgrass, 1999).**
Temporal database research separates the **valid time** of a fact (when it is
true in the modelled reality) from its **transaction time** (when it is stored
as current in the database); the consensus glossary defines the valid-time
lifespan as the time when the object exists in the modelled reality and the
transaction-time lifespan as the time when it is current in the database
(Jensen et al., 1998). This distinction matters for law because retroactive
amendments, later corrections and newly discovered errors change what is known
about past validity, not merely what is valid now. A point-in-time view must
state whether it answers "what was valid then" or "what did the system record
then about what was valid then".

**Event sourcing (Fowler, 2005; Overeem et al., 2021).**
Fowler's pattern definition stores all changes to application state as a
sequence of events so past states can be reconstructed and state can be adjusted
for retroactive changes (a 2005 practitioner article, not peer-reviewed).
Overeem et al.'s empirical study of 19 event-sourced systems with 25 engineers
identifies five practitioner challenges: event-system evolution, steep learning
curve, lack of available technology, rebuilding projections, and data privacy;
for evolution they document tactics such as versioned events, weak schema,
upcasting, in-place transformation and copy-and-transform (abstract). This is
evidence that an event log is a viable implementation pattern with real
evolution/projection costs, not a complete domain model; if used, it must handle
changing event schemas and rebuildable projections.

## 3. Candidate abstractions and how they compare

### 3.1 The proposed layered model, concept by concept

The proposed model is a sound starting point, but six refinements are
necessary if it is to survive the evidence: define scope and granularity
explicitly; distinguish identity from citation; separate legal change from
both amending instructions and computed diff; give temporal and provenance
facets first-class status; make the editorial/enacted boundary explicit; and
treat Proposal as a separate optional lifecycle rather than a stage of Legal
instrument.

| Proposed abstraction | Evidence-supported role | Strengths | Failure modes / required qualification |
| --- | --- | --- | --- |
| **Legal system** | The legal order/source framework whose instruments are modelled, distinct from issuing authority and territorial application. | Separates otherwise colliding identities; matches standards' jurisdiction/authority/extent distinctions and the existence of common-law, civil-law, mixed, federal, subnational and supranational systems (LegalRuleML §2.1; ELI ontology; USLM User Guide; LexML Parts 1–2; legislation.gov.uk legislation model; OECD §3 Box 3.1). | "Jurisdiction" and "legal system" are overloaded. A legal system may nest (federation, EU/member state) and a rule may apply beyond the issuer's territory. Define separately from issuing authority and extent; keep system-specific vocabularies in adapters. |
| **Legal instrument** | Durable, abstract identity of an enacted legal work across its text versions (Work/LegalResource/item/amended statute). | Stable anchor for provisions, changes, provenance and citation; allows multiple text versions and amendments without losing the law's identity (IFLA LRM; ELI/Work; Akoma Ntoso Work; Cross, 2025). | Identity can change or be contested on repeal/re-enactment, codification, consolidation, merger/split, or title/number reuse. Do not key identity on title, number or URL; record creation/enactment and succession/replacement relations; map external IDs. |
| **Provision** | Addressable structural/normative unit within an instrument, and the target of citation and amendment. | Supports change targeting and meaningful textual diffs at a granularity finer than a whole document; corresponds to legal-document Basic_Unit and standards' subdivisions (Palmirani, Cervone & Vitali, 2011, §10.4; Palmirani, 2011, §7.1.2; Akoma Ntoso Naming Convention; USLM User Guide §9, §12; Syncopate Lab, 2024, GHIs). | Structure is legal-system- and instrument-specific; provisions can be unnumbered, renumbered, split, joined, moved, or exist in tables/annexes. Identity must be separate from the mutable citation label/path, and provision lineage (same/renamed/split/merged) is needed. Allow fragments/spans/ranges outside a provision. |
| **Text version** | Immutable coherent textual state of an instrument (or explicitly bounded part) as realised in a source or consolidation. | Provides the coherent text needed for reading, citation, diffing and audit; separates content from file format; matches Expression/version/consolidated version (IFLA LRM; Palmirani, 2011; Akoma Ntoso Expression; legislation.gov.uk version). | There is not necessarily one global version per instrument: changes commence partially, apply only by extent/language, or create concurrent/prospective versions (USLM §7; ELI dates; legislation.gov.uk model; Palmirani §7.4). Enacted original and editorial consolidation must be distinguished. A Text version should declare its scope (whole instrument or part), source/authority, provenance, editorial status and basis. |
| **Point-in-time view** | Derived reading of law at a chosen temporal/contextual position, assembled from versions/changes rather than a new legal fact. | Answers historical/as-of questions without storing every possible combination; aligns with Palmirani's point-in-time and cross-reference consistency, dated versions, virtual expressions and temporal queries; supports navigation and research (Palmirani, 2011, §7.1.2; Martínez et al., 2003; legislation.gov.uk XML formats; ELI `version_date`; Syncopate Lab, 2024 use cases). | A single date is insufficient: entry into force, efficacy/applicability, repeal/end, transitional/retroactive rules, extent, language and status (prospective/current) are different axes (Palmirani §7.4.2; ELI ontology; USLM §7.4; legislation.gov.uk model; Jensen et al., 1998). Views are derived and may be incomplete or contested; they should expose sources, assumptions, uncertainty and whether they are "as valid" or "as recorded". |
| **Legal change** | An enacted legal event/relationship/effect that modifies, repeals, commences or otherwise affects law, distinct from resulting text and from the instruction text that evidences it. | Keeps provenance and legal cause separate from text; supports non-textual and status/scope/power changes, retroactivity and multiple targets; matches ELI `changes`/`amends` (contrasted with `corrects` and editorial `consolidates`), Palmirani's modification taxonomy, LegalRuleML's normative effects, USLM actions and legislation.gov.uk effects. | Overloaded: amendment act/provision (instruction), legal effect/relationship, application event and set of operations are different things. Changes can be partial, ambiguous, conditional, delayed/suspended, retroactive, multi-target or non-textual; not every change yields a textual diff (Palmirani §7.1–7.3; ELI ontology; Akoma Ntoso schema; legislation.gov.uk effects; Etcheverry et al., 2024). Do not fold editorial corrections or consolidation into Legal change. |
| **Proposal** | A pre-enactment legislative project/work and its activities and successive draft versions, separate from enacted law; may express proposed changes and foreseen impacts. | Prevents proposals from contaminating enacted versions/changes; permits future views of proposed vs current law without pretending proposals are law; matches ELI-DL's LegislativeProject/LegalActivity/LegislativeProjectWork, USLM's bill/pre-enactment amendment vocabulary, Akoma Ntoso bill/amendment structures and drafting-stage RaC (ELI-DL v3; USLM User Guide §6.2; OECD/NZ; Waddington, 2021). | "Proposal" is ambiguous: a bill/draft instrument, a proposed change clause, or a user-suggested edit. Proposals have their own lifecycle/status and versioned documents; foreseen impact is not a Legal change. Keep it separate and optional; user-suggested edits would be authoring/annotation, outside difflaw's stated non-goals. |
| **Diff** | Derived comparison between two content states (Text versions, views, or proposal vs current), optionally linked to Legal changes. | Makes change visible and reviewable; supports "read legal code as textual diffs"; can be recomputed and checked against sources; Syncopate Lab's requested changelogs and legal change-log use cases show demand (Syncopate Lab, 2024, DR4/DR10; Cross, 2025). | A diff is not a legal fact. Some legal changes are non-textual; some textual differences are editorial corrections, reformatting or consolidation artifacts. Plain textual diff misreads relocation/renumbering as insert/delete and can miss meaning-bearing formatting (Palmirani §7.1.1.3); automated application of amendments is error-prone (Etcheverry et al., 2024). It needs base/result provenance, alignment/scope, uncertainty and optional change links; never treat it as authoritative text. |

### 3.2 Alternatives compared across the six dimensions

The following matrix compresses the comparison required by Q1. The paragraphs
after it record the main evidence for each row.

| Alternative | Versioning | Provision identity | Change vs resulting text | Proposals | Temporal views | Editorial vs enacted |
| --- | --- | --- | --- | --- | --- | --- |
| **Single-document snapshots** | One text per document/date; amendment history is external or overwritten. | Weak: identity follows document numbers/paths; renumbering/split/join breaks. | Change record separate from snapshot or lost; result is conflated with legal state. | Draft/bill snapshots may exist, but no unified lifecycle. | Pick a whole snapshot by date; misses partial commencement, concurrent/prospective versions. | Consolidated edition can look identical to original; provenance often weak. |
| **Per-provision validity periods** | Provision-level intervals; whole-instrument states are assembled. | Requires stable IDs; lineage across renumber/split/join must be explicit. | Stores resulting text intervals, not the legal change/instruction taxonomy; non-textual changes invisible. | Not addressed. | Good for partial commencement and extent; a single interval is insufficient for multiple temporal axes and retroactivity. | No inherent distinction; editorial text must be labelled separately. |
| **Event-sourced amendment histories** | State is a projection of an ordered event log; past states rebuilt by replay. | Identity depends on event schema; can model split/merge/renumber as events. | Change is explicit; resulting text is derived. Risk: events/projections encode interpretation and may be incomplete. | Can add proposal events, but must separate proposal lifecycle from enactment. | Replay to a time; retroactive changes possible via replay/fork, but projection logic and event evolution are costly. | Editorial consolidation/correction must be separately typed; log is not official text. |
| **FRBR-style work/expression** | Work stable; Expression per content version; Manifestation per format. | Components/subdivisions possible, but no inherent legal provision identity across versions. | Models bibliographic relations, not legal change; derivation links are not amendment taxonomy. | FRBR alone has no proposal lifecycle; ELI-DL adds projects/works. | Expression selection by date/language possible, but legal validity/temporal axes not built in. | Distinguishes intellectual content/form, not enacted vs editorial consolidation. |
| **Rule-as-code / executable law** | Rule sets/formal models may be versioned separately from legal text. | Model/rule units, not necessarily text provisions; isomorphism is an aim. | Can link formal and textual changes, but mapping is interpretive and maintenance-heavy. | Drafting-time RaC can test proposed rules, while still separate from enactment. | Can compute outcomes for facts/time if fully formalised; not all law is computable; legal temporal concepts complex. | Formula/implementation is an interpretation, not authoritative law; risk of conflation. |
| **Proposed layered model** | Instrument identity + Text versions + derived views; change records separate. | Stable Provision identity separate from citation, with explicit lineage. | Legal change separate from text, diff and an amending instruction. | Separate optional proposal lifecycle; proposed vs foreseen vs enacted. | Parameterised derived view over versions/changes with explicit temporal axes and provenance. | Explicit provenance/editorial status; clear boundary between original, consolidated and derived. |

**Evidence and trade-offs for each alternative.**

*Single-document snapshots.*
Snapshots are valuable for preserving exactly what an official source
published—especially original enacted text and its formatting—and are simple to
archive and cite. As a sole model they fail against four pieces of evidence:
(1) Cross (2025) shows contemporary statutes are multitemporal, amended
thousands of times, with individual sections amended dozens or hundreds of
times, and that presenting only the current unified text hides the amendatory
dimension; (2) Palmirani (2011, §7.1.2) shows retroactive changes can break the
persistency of a whole-document version chain and require forking it; (3)
standards and production systems need concurrent/prospective versions by
extent, language and date (legislation.gov.uk legislation model and XML formats;
USLM §7; ELI ontology); and (4) provision identity and citation stability are
lost when each snapshot renumbers or reformats the text. Snapshot artifacts
therefore belong in provenance/source capture, not as the only abstraction.

*Per-provision validity periods.*
Per-provision intervals are a useful lower-level mechanism for partial
commencement, amendment and extent, and standards such as USLM version at low
hierarchy levels; legal changes often target individual provisions, and the
New Zealand Parliamentary Counsel Office report recommends identifiers fine
enough to address provisions, table cells and character strings (Syncopate
Lab, 2024, DR5–DR11; USLM User Guide §7; Palmirani §7.1.2
granularity). As the sole model they are insufficient: USLM warns that
`startPeriod`/`endPeriod` may not correspond to effective or repeal dates and
that overlapping temporal states multiply when versions are not kept at low
levels (USLM User Guide §7.4); a provision can have distinct enactment,
efficacy, applicability and internal temporal conditions (LegalRuleML §2.2);
legal changes can alter meaning, scope, status or powers without altering text
(Palmirani §7.3.1); and renumbering/split/join/movement require identity
lineage, not merely a new text interval. Provision-level intervals should be a
possible representation below or alongside coherent Text versions and derived
views, not the whole ontology.

*Event-sourced amendment histories.*
Event sourcing is an attractive fit for the change-centric part of the law: it
supports append-only audit, replay to a past state, and adjustment for
retroactive changes (Fowler, 2005), and Palmirani's event-driven approach
explicitly tracks the full sequence of modificatory events and their temporal
order (§7.1.2). Its failure modes are equally clear. An event log is only as
complete and correct as its sources; legal amendments can be ambiguous,
incomplete, conditional or non-textual, and a projection algorithm must decide
how they apply—an interpretive and editorial step (Palmirani §7.1.1–7.3;
legislation.gov.uk effects; Etcheverry et al., 2024). Event-sourced systems
face schema evolution, projection rebuilding and learning costs (Overeem et
al., 2021), and retroactive or conflicting changes require explicit
versioning/forking and conflict resolution (Palmirani §7.1.2; LegalRuleML
§2.2). A pure event log also hides the authoritative text of a consolidated
version, which users cite and which may contain editorial annotations
(Cross, 2025; Syncopate Lab, 2024). Event sourcing is therefore best treated
as an optional implementation/audit pattern behind explicit change records and
immutable text versions, not as the domain vocabulary.

*FRBR-style work/expression models.*
FRBR/LRM contributes the key distinction between an abstract Work, a content
Expression and a Manifestation, and is used by ELI, Akoma Ntoso, LexML and
legislation.gov.uk (see ticket 01 note; IFLA LRM). But its own standard says
the exact Work/Expression boundaries are not governed by the model and can
vary by community (IFLA LRM, Work/Expression definitions); legal projects using
FRBR had to adapt it with FRBRoo and an explicit time/lifecycle dimension
(Lima et al., 2008); and legal standards differ on whether a consolidated
version is a new resource or another expression (ELI ontology), or a derivative
work (LexML Part 1). FRBR does not model legal change, validity, commencement or
proposals. It is best used as an interoperability map (Legal instrument ≈
Work, Text version ≈ Expression, file ≈ Manifestation), not as difflaw's
vocabulary or complete model.

*Rule-as-code / executable-law models.*
Executable models have real strengths: they force precision, can expose gaps
and inconsistencies, support testing and policy analysis, and enable
calculations/eligibility services (OECD, 2020; New Zealand Government, 2018;
Merigoux et al., 2021; LegalRuleML). But the evidence does not support making
them difflaw's core: only a subset of law is computation-like (Catala §2;
Barraclough et al., 2021); coding choices are interpretive and must be
documented and validated (Burdon et al., 2024; LegalRuleML §2); executable
implementations can be wrong even in narrow domains (Catala); and authority,
rule-of-law and separation-of-powers concerns are substantial (Zalnieriute et
al., 2019; Cobbe, 2019; Barraclough et al., 2021; Kennedy, 2024; Deakin &
Markou, 2020). Rule-as-code representations are also heavy and legal-system
specific (LKIF, LegalRuleML) and do not supply a document/version model; when
formal models are maintained alongside text, they need explicit links to
changes and versions (Szoke et al., 2012). Difflaw's core should remain
textual/documentary and may later link to external rule annotations or
executable models as a separate layer.

### 3.3 Synthesis for the object model

The evidence converges on a **layered, provenance-first model with separate
change records and derived views**, not any single baseline:

- **Identity:** Legal system → Legal instrument → Provision (identity and
  structure), with Text versions realizing text for those provisions.
- **Legal content vs carriage:** Text version is content; publication format,
  source files and copies are provenance/carriers and need not be core objects.
- **Change:** Legal change is an enacted event/relationship/effect; an amending
  provision's instruction text belongs to its own instrument/provision; the
  resulting text lives in Text versions; Diff is derived.
- **Time:** Text versions and changes carry multiple temporal facts; Point-in
  time views are parameterised derived readings, with explicit axes and
  provenance, not a single date lookup.
- **Proposal:** separate pre-enactment lifecycle, not an instrument version or
  a Legal change; can be deferred from initial scope.
- **Editorial boundary:** explicit provenance/status distinguishes original
  enacted text, official consolidation/edition, editorial revision/correction
  and derived diff/point-in-time output.

This is essentially Palmirani's "changes and consolidation are two sides of
the same coin" plus later work on dynamic version generation, legal-document
ontologies, temporal databases, and the official/editorial source distinction.

## 4. Evidence-backed pitfalls and things not to copy

1. **Do not equate "law as code", "rules as code" and "code is law".**
   Lessig's "code is law" is about architecture regulating behaviour (Lessig,
   1999); Rules as Code is a policy programme for machine-consumable rules
   (OECD, 2020; New Zealand Government, 2018); Waddington's legislative-drafter
   account is closer to marking up legislation while drafting (Waddington,
   2021). Using the terms interchangeably will mislead users and overpromise.

2. **Do not treat machine-readable publication or XML mark-up as
   machine-consumable or executable law.**
   The OECD distinguishes machine-readable from machine-consumable (Box 2.2);
   Wong's levels separate digital publication from declarative rules with
   engines, ontologies and automation (Wong, 2020; OECD Box 2.1); and
   Barraclough et al. (2021) show that coded models may be non-authoritative
   interpretations. Difflaw can publish structured text and diffs without
   claiming executable legal effect.

3. **Do not make a full legal ontology or executable rule language the core
   model.**
   LKIF Core and LegalRuleML are large, formal, knowledge-representation
   projects oriented to legal reasoning; LKIF's core paper does not provide an
   instrument/version/change ontology (Hoekstra et al., 2007; Palmirani et
   al., 2011). Casellas (2011) documents why formalising legal knowledge is
   hard: law is pseudo-formalised, often intentionally ambiguous, and
   constantly changing. Use only the small set of document/lifecycle concepts
   difflaw needs.

4. **Do not assume all law is computable or that coding is a neutral
   translation.**
   Catala explicitly limits itself to situations where human judgment is not
   generally expected (§2); Burdon et al. (2024) found interpretive choices at
   every ambiguous provision and argue literal isomorphism is inadequate;
   Barraclough et al. (2021) argue ambiguity can be intentional and judicial
   interpretation cannot be replaced by code; Zalnieriute et al. (2019) and
   Kennedy (2024) identify rule-of-law, review and separation-of-powers risks.
   Keep executable semantics out of the core.

5. **Do not collapse Legal change, amendment instruction, resulting text and
   Diff into one concept.**
   A change is an enacted effect/event; an amending provision's text is a
   source instruction; the resulting text belongs to a new coherent state; and
   a diff is a comparison (Palmirani, 2011; ELI ontology's `changes`/
   `amends` and separate editorial `consolidates`; legislation.gov.uk effects;
   USLM §4.3). Merging them
   makes provenance and audit impossible and hides non-textual changes.

6. **Do not assume every legal change is textual, complete, unambiguous or
   automatically applicable.**
   Palmirani's taxonomy includes meaning, scope, temporal, status and
   conferred-power changes alongside textual ones (§7.3.1); Akoma Ntoso marks
   modifications incomplete/excluded; ELI `changes` covers non-textual and
   consequential changes; legislation.gov.uk records effects and non-textual
   amendments without machine-readable application instructions; LegalRuleML
   models defeasibility, validity and ex tunc/ex nunc effects. A change record
   may have no diff, or several diffs, or only metadata.

7. **Do not store only single-document snapshots or overwrite prior text.**
   Cross (2025) shows amended statutes are multitemporal and that presentist
   consolidated texts obscure amendatory history; Palmirani (2011, §7.1.2)
   shows retroactive changes can break whole-document version chains; and
   standards need concurrent/prospective versions (legislation.gov.uk; USLM;
   ELI). Keep immutable source texts and change links, not just a latest
   snapshot.

8. **Do not use per-provision validity intervals as the only temporal model.**
   USLM warns version periods may not match effective/repeal dates and
   overlapping states grow; LegalRuleML has multiple temporal properties
   (enactment, efficacy, applicability, dynamic conditions); Palmirani
   distinguishes several static dates and dynamic intervals and requires a
   validation network and granularity; provision identity can change through
   renumbering/split/join. Intervals are useful components, not the whole model.

9. **Do not make an event log the sole source of truth or assume replay is
   interpretation-free.**
   Event sourcing supports audit and retroactive replay (Fowler, 2005), but
   legal "events" may be missing, ambiguous, conditional or non-textual;
   applying them is an editorial/interpretive operation (Palmirani, 2011;
   legislation.gov.uk effects; Etcheverry et al., 2024). Event-sourced systems
   also suffer schema evolution, projection rebuild and operational costs
   (Overeem et al., 2021). Keep authoritative text versions and human-curated
   consolidation alongside any event record.

10. **Do not import FRBR's four levels or labels as difflaw's core
    vocabulary.**
    IFLA LRM states that Work/Expression boundaries are not governed by the
    model and are community-dependent; legal projects had to adapt FRBR to
    FRBRoo and add legal lifecycle/time (Lima et al., 2008); legal standards
    themselves differ on whether a consolidated version is a new resource or an
    expression (ELI ontology; LexML Part 1). Use FRBR only as a mapping and
    omit Manifestation/Item unless needed.

11. **Do not confuse editorial consolidation, revision and correction with
    enacted legal change.**
    ELI separates `amends`/`changes` from `corrects` and editorial
    `consolidates`; legislation.gov.uk revised versions include editorial
    annotations; the PCO report quotes s 79A stating that editorial metadata, links, legislative
    history and aids do not form part of the official text of legislation
    (Syncopate Lab, 2024); Cross (2025) notes the U.S. Code's editorial
    omissions and arguably nonauthoritative presentation. Every text/change/diff
    should carry provenance and editorial status; rectification/erratum
    treatment must be explicit.

12. **Do not model time as a single date or timeline.**
    Standards separate adoption/signature, publication, version date, entry
    into force, applicability, efficacy, end of force, prospective/current
    status, and extent/language (ELI ontology; LexML Part 1; USLM §7.4;
    legislation.gov.uk model). Temporal databases separate valid time from
    transaction time (Jensen et al., 1998), which matters for retroactivity and
    late corrections. A single date-only field will mis-answer legal
    point-in-time questions.

13. **Do not conflate proposals with enacted law or proposed edits with legal
    changes.**
    ELI-DL is a separate extension with LegislativeProject, LegalActivity and
    LegislativeProjectWork (successive versions and proposed amendments,
    including foreseen impact on existing law); USLM distinguishes bills and
    pre-enactment amendments and uses different action verbs; Akoma Ntoso has
    bill/amendment structures. Proposals have their own statuses/versions and
    can never be silently promoted to Legal change; user-suggested edits are
    annotation/authoring, outside difflaw's scope.

14. **Do not use citation numbers, paths or titles as permanent identity.**
    Renumbering, split/join, relocation and number reuse can occur; Akoma
    Ntoso separates stable Work IDs (`wId`) from expression-level IDs (`eId`)
    and the Naming Convention notes names must work across versions; USLM
    separates immutable `@id` from mutable `@temporalId`; Syncopate Lab (2024)
    recommends granular identifiers plus version numbering and URLs. Keep stable local
    IDs with explicit lineage and map external identifiers/citations as
    adapters.

15. **Do not import legal-system-specific conventions into the generic core.**
    Brazilian authority/URN rules and Lei Complementar 95/1998 hierarchies,
    U.S. Code paths, EU transposition relations, and UK extent/language rules
    are adapter concerns (ticket 01 note; LexML Parts 1–3; USLM User Guide;
    ELI ontology; legislation.gov.uk model). The core should model Legal
    system, authority and extent as distinct concepts so those conventions can
    be mapped without contaminating other legal systems.

16. **Do not treat "single source of truth" as a single present-tense text or
    treat derived views as authoritative.**
    The value of a single source depends on versioning, change-log and
    provenance around it (Syncopate Lab, 2024, DR2–DR11; Palmirani, 2011,
    §7.1.2 transparency/traceability); point-in-time views and diffs may be
    incomplete or interpretive (Etcheverry et al., 2024; legislation.gov.uk
    effects; Akoma Ntoso incomplete flags). Expose sources, assumptions and
    uncertainty, and do not call derived output official law.

## 5. Implications for difflaw and recommended basis for an ADR

### 5.1 Recommended conceptual model (terms and relationships)

The following is a recommendation for the ADR, keeping difflaw's vocabulary
plain and legal-system-independent while retaining the distinctions the
research supports.

- **Legal system** — the legal order whose instruments difflaw is modelling
  (it may nest, e.g. federation or supranational order). Keep **issuing
  authority** and **territorial application/extent** separate from it.
- **Legal instrument** — the durable identity of an enacted legal work across
  its text history. It has a creation/enactment provenance and lifecycle
  relations (amendment, repeal, replacement, succession); titles, numbers and
  external IDs are labels/mappings, not identity. A Proposal is not a Legal
  instrument.
- **Provision** — an addressable structural/normative unit within a Legal
  instrument, defined at adapter-chosen granularity. A Provision carries
  identity and structure; its text lives in Text versions. Identity is
  distinct from its citation label/path and must survive or explicitly record
  renumbering, split, join, move and repeal/re-enactment. Ranges, fragments and
  character spans (for exact changes/diffs) may be separate addressing
  mechanisms.
- **Text version** — an immutable, coherent text state of a Legal instrument
  or explicitly bounded part, with scope, source/authority, provenance,
  editorial status and basis. It may be an original enacted text, an official
  published/consolidated edition, or a clearly labelled editorial/derived
  version. It is content, not a file format; one amendment need not create one
  global version.
- **Legal change** — an enacted legal event, relationship or effect that
  changes, commences, suspends, repeals or otherwise affects law. Record its
  type/taxonomy, source (e.g. amending instrument/provision), target(s),
  temporal conditions, status/completeness and provenance. It is distinct from
  the amending instruction text (which is text in a source instrument), from
  the resulting Text version, and from any Diff. It may be textual or
  non-textual and may have no text diff.
- **Point-in-time view** — a derived, read-only reading of an instrument or
  corpus at an explicit temporal/contextual position, assembled from Text
  versions and Legal changes. It is parameterised (valid-time as-of vs
  recorded-time as-of; entry into force, applicability, extent, language,
  prospective/current status, etc.), carries its sources/assumptions/uncertainty
  and is not itself authoritative law.
- **Proposal** — an optional, separate pre-enactment lifecycle (legislative
  project/work/activity, drafts, proposed amendments and foreseen impacts).
  Proposed changes are not Legal changes until enacted; Proposal documents may
  reuse text/provision machinery but are distinct from Legal instruments.
- **Diff** — a derived comparison between two content states (Text versions,
  views, or proposal vs current), with base/result provenance, scope,
  alignment and uncertainty. It may link to the Legal change(s) that explain
  it, but is not authoritative text and may reflect editorial correction,
  renumbering/relocation or consolidation artifacts rather than a legal change.

Supporting facets rather than extra top-level nouns are recommended for:
**temporal facts/validity** (multiple dates and intervals; valid time vs
transaction/record time), **provenance/authority/editorial status** (source,
publisher, edition, correction/rectification, derivation), and **provision
lineage** (same/renamed/split/merged/moved identity).

### 5.2 Decisions recommended for the ADR

The ADR should record the following as a coherent package, with the sources
above as rationale:

1. **Adopt the layered model** (Legal system, Legal instrument, Provision,
   Text version, Point-in-time view, Legal change, Proposal, Diff) with the
   definitions and refinements in §5.1. Include the explicit separation of
   issuing authority and extent from Legal system, and of Provision identity
   from citation labels.
2. **Use a hybrid versioning model**, not any single alternative: immutable
   source texts/Text versions + explicit Legal change records + derived
   Point-in-time views and Diffs; allow provision-level content states/validity
   intervals as an implementation detail where useful. Reject single-document
   snapshots, per-provision intervals, event sourcing, strict FRBR or
   executable rules as the sole foundation.
3. **Keep Legal change distinct from amendment instructions, resulting text
   and Diff.** A Legal change records the enacted legal effect/event and links
   source(s) to target(s); the instruction is text in the source instrument;
   resulting content is a Text version; a Diff is a derived comparison. Support
   non-textual and no-diff changes explicitly.
4. **Model temporal semantics explicitly.** No single date-only timeline.
   Support multiple temporal dimensions and distinguish valid time from
   transaction/record time; make partial/incomplete/conditional/retroactive
   changes explicit. Point-in-time views must state their axes and assumptions.
5. **Make provenance and the editorial/enacted boundary first-class.** Label
   original enacted text, official consolidation/edition, editorial
   revision/correction and derived view/diff; keep corrections/rectifications
   and consolidation separate from Legal change; do not present derived output
   as official law.
6. **Keep the core textual/documentary, not executable.** Do not put rule
   evaluation, legal reasoning, executable-law semantics or legal advice in the
   core model. Allow future external annotations/formal models to link to
   Provisions/Changes if needed, but treat them as separate interpreted layers.
7. **Treat Proposal as an optional, separate lifecycle.** Do not subtype it as
   a Legal instrument/version or a Legal change; proposed changes/foreseen
   impacts are not enacted effects. Decide separately whether difflaw ingests
   proposals in its initial implementation; the vocabulary boundary should
   remain clear.
8. **Use FRBR only as an interoperability mapping.** Map Legal instrument to
   Work-like and Text version to Expression-like concepts when exchanging with
   ELI/Akoma/LexML/legislation.gov.uk, but keep difflaw's own plain terms and
   do not core-model Manifestation/Item unless a concrete requirement justifies
   them.
9. **Keep adapter concerns at the boundary.** Legal-system-specific types,
   authorities, hierarchies, identifier syntaxes, date vocabularies and
   normalization rules belong to adapters/mappings; the core owns the
   legal-system-independent identities, text/version, change, provenance and
   derived views.

### 5.3 Consequences and trade-offs

- The model is deliberately richer than a snapshot store: it needs identity and
  lineage tables/links, change records, provenance, and careful rendering of
  derived views/diffs. Palmirani's validation network and completeness/
  persistency principles explain why shortcuts fail.
- It preserves explanatory power and auditability for legal change, and avoids
  turning editorial choices into false legal facts; the cost is that some
  questions (e.g. "what is the exact official consolidated text on date X?")
  cannot be answered automatically unless authoritative source text is
  available and provenance is recorded. That is the correct trade-off: a
  derived view should say "derived from these sources with these assumptions"
  rather than inventing authority.
- Keeping executable models out of the core protects difflaw's scope and
  avoids the governance, correctness and rule-of-law issues identified in the
  literature; the cost is that future rule-checking features will require a
  separate adapter/extension and explicit validation.
- Provision identity across renumbering/split/join and temporal dimensions is
  the hardest part of the model; treating it as a first-class design problem
  (rather than an ID-string convention) is necessary.

### 5.4 Open questions for the ADR and later tickets

1. **Scope of Text version:** Is a Text version always a text state of a whole
   Legal instrument, or also of a Provision/bounded part? If both, what is the
   identity rule and how are fragments related to instrument versions? (The
   proposed model says "coherent content state"; standards support both
   instrument-level Expressions and fragment-level versions.)
2. **Change granularity:** Is one Legal change one enacted operation, one
   amending provision, or a grouped set of effects? How should multi-target
   changes and a single amending provision producing several operations be
   represented? (Palmirani's modification taxonomy and ELI `changes` allow
   grouping; decide the core unit.)
3. **Change application/effect object:** Is a separate "application" (the
   event/record of applying a change to produce a Text version) needed, or can
   links between Legal change ↔ Text version/Diff suffice? Evidence requires
   traceability, but does not prescribe one cardinality.
4. **Temporal axes:** Which dates/relations are core (enactment/signature,
   publication, entry into force, efficacy, applicability, end/repeal,
   version/point-in-time date, transaction/record date) and which are adapter
   metadata? How are retroactive changes and `ex tunc`/`ex nunc` effects
   represented?
5. **Rectification/erratum and corrections:** Are rectifications (e.g.
   Brazilian *retificação*) enacted changes, editorial corrections, or a
   distinct change type? How does difflaw represent an official corrigendum
   that changes text after publication? (ELI `corrects` vs `amends`;
   legislation.gov.uk revision/correction; Syncopate Lab, 2024, quoting
   s 79A.)
6. **Provision identity and lineage:** What identity events are needed for
   renumbering, split, join, relocation, repeal and re-enactment? Do provisions
   have stable identity lifetime beyond an instrument version? (Akoma
   `wId`/`eId`, USLM `@id`/`@temporalId`, Syncopate Lab GHIs, Palmirani
   modification taxonomy.)
7. **Proposal semantics:** Does "Proposal" mean a legislative project (ELI-DL
   LegislativeProject), a proposal document/version, or a proposed change to
   law? If difflaw will not ingest draft legislation initially, should Proposal
   be reserved as an extension only?
8. **Diff granularity and alignment:** Should Diff align to Provision identity
   (and sub-provision spans), raw text, or both? How are moves, renumbering,
   splits/joins and formatting-only changes represented? (Palmirani, 2011,
   §7.1.1.3; Syncopate Lab GHIs; provision identity decisions.)
9. **Editorial consolidation status:** How should difflaw classify an official
   consolidated text vs an original enacted text vs a derived/editorial
   reconstruction? What minimum provenance/status fields are mandatory on Text
   version and Diff?
10. **Brazilian adapter mapping (deferred):** Which local concepts map to
    Legal system/authority/extent, instrument types, Provision identity,
    rectification, consolidated text and publication dates? This note does not
    settle Brazilian mapping; it only establishes that these should be adapter
    mappings over the legal-system-independent core.

## 6. Primary sources

### 6.1 Rules as Code, computational law, and critique

- Barraclough, T., Fraser, H., & Barnes, C. (2021). *Legislation as Code: Report for the New Zealand Law Foundation* (March 2021). <https://hamish.dev/research/lac/index>
- Burdon, M., Huggins, A., Godfrey, N., Simcock, R., Buckley, J., Slevin, S., & McGowan, S. (2024). From Rules as Code to Mindset Strategies and Aligned Interpretive Approaches. *Journal of Cross-disciplinary Research in Computational Law*, 2(1). <https://journalcrcl.org/crcl/article/download/33/46>
- Cobbe, J. (2019). Administrative law and the machines of government: judicial review of automated public-sector decision-making. *Legal Studies*, 39(4), 636–655. <https://doi.org/10.1017/lst.2019.9>
- Deakin, S., & Markou, C. (Eds.). (2020). *Is Law Computable? Critical Perspectives on Law and Artificial Intelligence*. Hart Publishing. <https://doi.org/10.5040/9781509937097>
- European Legislation Identifier for Draft Legislation (ELI-DL), version 3 (2023). Publications Office / Interoperable Europe. <https://op.europa.eu/en/web/eu-vocabularies/dataset/-/resource?uri=http://publications.europa.eu/resource/dataset/eli-dl> and <https://interoperable-europe.ec.europa.eu/collection/eli-european-legislation-identifier/solution/eli-ontology-draft-legislation-eli-dl>
- Kennedy, R. (2024). Rules as code and the rule of law: ensuring effective judicial review of administration by software. *Law, Innovation and Technology*, 16(1), 170–193. <https://doi.org/10.1080/17579961.2024.2313801>
- Lessig, L. (1999). *Code and Other Laws of Cyberspace*. Basic Books. Author PDF: <https://lessig.org/images/resources/1999-Code.pdf>
- Love, N., & Genesereth, M. (2005). Computational law. In *Proceedings of the 10th International Conference on Artificial Intelligence and Law (ICAIL '05)*, 205–209. ACM. <https://doi.org/10.1145/1165485.1165517>
- Merigoux, D., Chataing, N., & Protzenko, J. (2021). Catala: a programming language for the law. *Proceedings of the ACM on Programming Languages*, 5(ICFP), 1–29. <https://doi.org/10.1145/3473582> (arXiv: <https://arxiv.org/abs/2103.03198>)
- Mohun, J., & Roberts, A. (2020). *Cracking the Code: Rulemaking for humans and machines*. OECD Working Papers on Public Governance No. 42. OECD Publishing. <https://doi.org/10.1787/3afe6ba5-en> (PDF: <https://oecd-opsi.org/wp-content/uploads/2022/03/rac-wp.pdf>)
- New Zealand Government, Service Innovation Lab (2018). *Better Rules for Government Discovery Report*. <https://www.digital.govt.nz/dmsdocument/95-better-rules-for-government-discovery-report/html>
- Waddington, M. (2021). Rules as Code. *Law in Context. A Socio-legal Journal*, 37(1), 179–186. <https://doi.org/10.26826/law-in-context.v37i1.134>
- Wong, M. W. (2020). *Rules as code: Seven levels of digitisation*. Singapore Management University School of Law Research Report. <https://ink.library.smu.edu.sg/sol_research/3093/>
- Zalnieriute, M., Moses, L. B., & Williams, G. (2019). The Rule of Law and Automation of Government Decision-Making. *Modern Law Review*, 82(3), 425–455. <https://doi.org/10.1111/1468-2230.12412>

### 6.2 Legal ontologies and document modelling

- Casellas, N. (2011). *Legal Ontology Engineering: Methodologies, Modelling Trends, and the Ontology of Professional Judicial Knowledge*. Springer. <https://doi.org/10.1007/978-94-007-1497-7> (Introduction chapter: <https://doi.org/10.1007/978-94-007-1497-7_1>)
- Hoekstra, R., Breuker, J., Di Bello, M., & Boer, A. (2007). The LKIF Core Ontology of Basic Legal Concepts. In *Proceedings of the Workshop on Legal Ontologies and Artificial Intelligence Techniques (LOAIT 2007)*, CEUR-WS Vol. 321, 43–64. <https://ceur-ws.org/Vol-321/paper3.pdf>
- Lima, J. A. de O., Palmirani, M., & Vitali, F. (2008). Moving in the Time: An Ontology for Identifying Legal Resources. In *Computable Models of the Law*, LNCS 4884, 71–85. Springer. <https://doi.org/10.1007/978-3-540-85569-9_5>
- Palmirani, M., Cervone, L., & Vitali, F. (2011). A Legal Document Ontology: The Missing Layer in Legal Document Modelling. In *Approaches to Legal Ontologies*, Law, Governance and Technology Series 1, 167–178. Springer. <https://doi.org/10.1007/978-94-007-0120-5_10>
- Palmirani, M., Governatori, G., Rotolo, A., Tabet, S., Boley, H., & Paschke, A. (2011). LegalRuleML: XML-Based Rules and Norms. In *Rule-Based Modeling and Computing on the Semantic Web* (RuleML 2011), LNCS 7018, 298–312. Springer. <https://doi.org/10.1007/978-3-642-24908-2_30>
- OASIS (2021). *LegalRuleML Core Specification Version 1.0* (OASIS Standard, 8 September 2021). <https://docs.oasis-open.org/legalruleml/legalruleml-core-spec/v1.0/os/legalruleml-core-spec-v1.0-os.html>
- Athan, T., Boley, H., Governatori, G., Palmirani, M., Paschke, A., & Wyner, A. (2013). OASIS LegalRuleML. In *Proceedings of the 14th International Conference on Artificial Intelligence and Law (ICAIL '13)*, 3–12. ACM. <https://doi.org/10.1145/2514601.2514603>

### 6.3 Legal-document versioning, change management, and legal theory

- Cross, J. M. (2025). The Amended Statute. *University of Chicago Law Review*, 92, 1291–1390. <https://lawreview.uchicago.edu/sites/default/files/2025-08/02_Cross_ART_FINAL_ONLINE_2.pdf>
- Etcheverry, M., Real-del-Sarte, T., & Chavallard, P. (2024). Algorithm for Automatic Legislative Text Consolidation. In *Proceedings of the Natural Legal Language Processing Workshop 2024*, 166–175. ACL. <https://doi.org/10.18653/v1/2024.nllp-1.13>
- Logghe, M., Van de Kerchove, K., & Moens, M.-F. (2000). Automatic version management of legislation: the Agora-Lex project. In *Proceedings 11th International Workshop on Database and Expert Systems Applications (DEXA 2000)*, 1051–1055. IEEE. <https://doi.org/10.1109/DEXA.2000.875156>
- Martínez, M. M., de la Fuente, P., Derniame, J.-C., & Pedrero, A. (2003). Relationship-Based Dynamic Versioning of Evolving Legal Documents. In *Lecture Notes in Computer Science*, 290–305. Springer. <https://doi.org/10.1007/3-540-36524-9_24>
- Palmirani, M. (2011). Legislative Change Management with Akoma-Ntoso. In G. Sartor, M. Palmirani, E. Francesconi, & M. A. Biasiotti (Eds.), *Legislative XML for the Semantic Web* (Law, Governance and Technology Series 4), 101–130. Springer. <https://doi.org/10.1007/978-94-007-1887-6_7>
- Spinosa, P., Giardiello, G., Cherubini, M., Marchi, S., Venturi, G., & Montemagni, S. (2009). NLP-based metadata extraction for legal text consolidation. In *Proceedings of the 12th International Conference on Artificial Intelligence and Law (ICAIL '09)*, 40–49. ACM. <https://doi.org/10.1145/1568234.1568240>
- Syncopate Lab (2024). *R&D on access to legislation data: Parliamentary Counsel Office New Zealand* (June 2024). <https://assets.ctfassets.net/49ei4dhxj2cb/3ZzSDvvlA3EJty0gmZUV0u/445edc3122a2a9c637318ce4d134cbab/PCO_report_on_access_to_legislation_data_from_Syncopate_Labs_2024.pdf>
- Szoke, A., Forhecz, A., & Strausz, G. (2012). A Unified Change Management of Regulations and their Formal Representations based on the FRBR Framework and the Direct Method. In *Legal Knowledge and Information Systems (JURIX 2012)*, Frontiers in Artificial Intelligence and Applications. IOS Press. <https://doi.org/10.3233/978-1-61499-167-0-147>

### 6.4 Bibliographic, temporal, and event-sourcing foundations

- Allen, J. F. (1983). Maintaining knowledge about temporal intervals. *Communications of the ACM*, 26(11), 832–843. <https://doi.org/10.1145/182.358434>
- Fowler, M. (2005). *Event Sourcing*. martinfowler.com (practitioner pattern article). <https://martinfowler.com/eaaDev/EventSourcing.html>
- International Federation of Library Associations and Institutions (IFLA). (2017, as amended 2021, issued 2024). *IFLA Library Reference Model: A Conceptual Model for Bibliographic Information* (P. Riva, P. Le Bœuf, & M. Žumer). <https://repository.ifla.org/rest/api/core/bitstreams/7d23aa55-1f85-490f-b500-6170285585a6/content>
- Jensen, C. S., Dyreson, C. E., Böhlen, M., et al. (1998). The Consensus Glossary of Temporal Database Concepts — February 1998 Version. In *Temporal Databases: Research and Practice*, LNCS 1399, 367–405. Springer. <https://doi.org/10.1007/BFb0053710> (PDF: <https://www2.cs.arizona.edu/~rts/pubs/LNCS1399.pdf>)
- Jensen, C. S., & Snodgrass, R. T. (1999). Temporal Data Management. *IEEE Transactions on Knowledge and Data Engineering*, 11(1), 36–44. <https://doi.org/10.1109/69.755613>
- Overeem, M., Spoor, M., Jansen, S., & Brinkkemper, S. (2021). An empirical characterization of event sourced systems and their schema evolution — Lessons from industry. *Journal of Systems and Software*, 178, 110970. <https://doi.org/10.1016/j.jss.2021.110970> (arXiv: <https://arxiv.org/abs/2104.01146>)
- Snodgrass, R. T., & Ahn, I. (1986). Temporal Databases. *Computer*, 19(9), 35–42. <https://doi.org/10.1109/MC.1986.1663327>

### 6.5 Standards and official legislative data models

- Akoma Ntoso Version 1.0: Part 1: XML Vocabulary and Part 2: Specifications (OASIS Standard, 29 August 2018). <https://docs.oasis-open.org/legaldocml/akn-core/v1.0/os/part1-vocabulary/akn-core-v1.0-os-part1-vocabulary.html> and <https://docs.oasis-open.org/legaldocml/akn-core/v1.0/os/part2-specs/akn-core-v1.0-os-part2-specs.html>
- Akoma Ntoso Naming Convention Version 1.0 (OASIS Standard, 21 February 2019). <https://docs.oasis-open.org/legaldocml/akn-nc/v1.0/os/akn-nc-v1.0-os.html>
- ELI Metadata Ontology, version 1.5. Publications Office of the European Union. <https://data.europa.eu/eli/ontology>
- LexML Brasil (2008). *LexML: Modelo de Referência (Part 1), LexML URN (Part 2), and XML Schema (Part 3)*, version 1.0. <https://projeto.lexml.gov.br/documentacao/>
- Legislation.gov.uk. Data reuse documentation: *Legislation model*, *Effects*, *Overview*, *XML formats*. <https://legislation.github.io/data-documentation/model/legislation.html>, <https://legislation.github.io/data-documentation/model/effects.html>, <https://legislation.github.io/data-documentation/model/overview.html>, <https://legislation.github.io/data-documentation/formats/xml.html>
- United States Government Publishing Office. *United States Legislative Markup (USLM) User Guide and Schema*. <https://github.com/usgpo/uslm/blob/main/USLM-User-Guide.md> and <https://github.com/usgpo/uslm>
