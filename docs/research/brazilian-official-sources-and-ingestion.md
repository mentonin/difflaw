# Research: Brazilian official legal sources and ingestion approach

Research for issue #4: research the official-source landscape and ingestion approach for difflaw's first vertical slice — Brazil's federal Constitution, then federal laws — without implementing source-specific parsers.

This note inventories the relevant official sources, assesses their authority, provenance, publication and amendment characteristics, formats, access constraints, and gaps, and recommends a conceptual acquisition, normalisation, and provenance flow for the Brazilian adapter and source intake.
It records findings and recommendations only; it does not decide the Brazilian adapter's term mappings, structural rules, temporal doctrines, or parser design.
Sources were accessed on 2026-12-31; several Brazilian portals changed in November 2026 and access conditions may change again.

## 1. Scope and source classification

The first vertical slice needs authoritative **Text versions** and **Legal changes** for:

1. the federal Constitution of 1988, including its amendments and the Ato das Disposições Constitucionais Transitórias (ADCT);
2. federal laws, following the roadmap order after the Constitution.

Later roadmap phases cover state and municipal law.
Because difflaw models **Legal time** rather than capture time, sources matter in two distinct ways: as evidence of the enacted text and its publication, and as evidence of when and how a Legal change took effect.

It is useful to separate five source roles, which are often confused in Brazilian legal publishing:

1. **Official publication** — the Diário Oficial da União (DOU), published by the Imprensa Nacional.
   This is where federal normative acts are officially published and where the certified electronic edition is the publication of record.
2. **Official compilations and legislative databases** — the Portal da Legislação (Planalto/Casa Civil), Portal normas.leg.br (Câmara and Senado), Câmara dos Deputados Legislação Informatizada (LegIn), and Senado Federal legislation services.
   These are official or state-operated, but their compiled or updated texts are editorial products and do not replace the DOU.
3. **Official indexes and identifiers** — LexML Brasil, legislative open-data APIs, and Portal da Legislação search/navigation.
   These help discover acts, map external identifiers, and cross-check relationships; they are not the authority for legal text or legal effect.
4. **Official historical collections** — the Coleção de Leis do Brasil and the Imprensa Nacional historical journal digitisation.
   These are official historical sources with digitisation and access caveats, especially for the period before the electronic DOU.
5. **Non-official indexes and copies** — civil-society gazette projects such as Querido Diário and third-party legal repositories.
   These may be useful for discovery or verification, but cannot be the sole authority for an authoritative record.

## 2. Source inventory

### 2.1 Diário Oficial da União (DOU) — Imprensa Nacional

**Operator and role.** The Imprensa Nacional, under the Presidency of the Republic, has competence to publish the DOU (Decreto nº 9.215/2017, art. 2, as amended).
It is the official publication for federal acts, including laws, complementary laws, decrees, decree-laws, provisional measures, and constitutional amendments.
The DOU is divided into sections; Section 1 carries normative acts of general interest, Section 2 personnel acts, and Section 3 contracts, notices, and similar acts.

**Publication regime and authority.** Since December 2017 the DOU is published exclusively electronically on the Imprensa Nacional portal (Decreto nº 9.215/2017, art. 3).
The publication must meet ICP-Brasil authenticity, integrity, legal validity, and interoperability requirements (art. 4), and the certified PDF editions carry digital certification.
The Imprensa Nacional is explicit that the open XML version does not replace the certified PDF publication.
This makes the certified DOU edition the primary artefact for an enacted **Text version** and for publication provenance.

**Coverage and history.**
The DOU has been published since 1862.
The Imprensa Nacional historically digitised official journals from 1808 to 2001, including the DOU from 1862, with a warning that digitised images may contain flaws.
DOU editions from 1990 onward are searchable in the Imprensa Nacional portal; searches before 2018 require the certified-version or complete-certified-edition modes.
At the access date, the Biblioteca Machado de Assis site was under maintenance, and the Imprensa Nacional stated that pre-1990 historical DOU content was being made available through INLabs.
Pre-1862 federal acts therefore depend on the Coleção de Leis do Brasil or other official historical collections rather than on the DOU.

**Formats and access.**
The Imprensa Nacional portal provides HTML acts, certified PDF editions, and search across editions.
Open-data XML editions are distributed as monthly ZIP archives by year, month, and section, on the Imprensa Nacional base de dados and the federal dados.gov.br portal, covering 2020 onward.
The open-data page says monthly files are published initially by the first Tuesday of the following month (or next business day), with a special daily arrangement for October 2026; the INLabs portal provides daily XML and PDF files for the most recent 120 days, after registration.
INLabs is described as experimental and states that its XML does not replace the certified version.
The open-data XML data dictionary was, at the access date, still listed as "to be made available".

**Identifiers and provenance.**
The DOU itself identifies an act by its publication date, section, page, and edition type (ordinary, extra, supplement).
It does not provide a single stable cross-act identifier in the publication citation.
HTTP access to in.gov.br may encounter an anti-bot/WAF challenge, and the INLabs API is behind a login and limited retention window.
Every capture therefore needs the exact source URL, retrieval time, edition metadata, the raw certified PDF (and XML/HTML when used), checksums, and any signature or authenticity verification result.

**Risks and limitations.**
Open XML from 2020 onward is machine-readable but is not the authoritative certified edition and lacks a published data dictionary.
Older acts require windowed PDF/HTML search or historical scans; OCR and image quality are variable.
The DOU publishes act text as enacted, not point-in-time consolidated text, and it does not itself provide a complete machine-readable amendment graph.

### 2.2 Portal da Legislação — Presidency of the Republic / Casa Civil

**Operator and role.**
The Portal da Legislação is maintained by the Presidency of the Republic through the Casa Civil and the Secretaria Especial para Assuntos Jurídicos (SAJ), with compilation work by the Centro de Estudos Jurídicos.
It calls itself merely informative ("caráter meramente informativo") and states that it does not replace the DOU (Portaria nº 130/2021, art. 3).
Portaria nº 130/2021 states that its content is free and may be used and shared, including derivative works, subject to attribution, the non-official/informative label, and restrictions on national emblems; gov.br pages also display a CC BY-ND 3.0 notice.
These terms should be treated as part of provenance and reuse records.

**Coverage.**
The portal presents the federal legislation collection from 1808 to the present, with more than 80,000 acts: constitutions, constitutional amendments, laws, complementary laws, delegated laws, decrees, decree-laws, provisional measures, and related acts.
Its FAQ says it provides federal legislation published in the DOU and does not provide state, municipal, or agency-specific acts.

**Formats, versions, and structure.**
The new Portal da Legislação launched on 13 November 2026 at `portaldalegislacao.presidencia.gov.br`.
The classic portal remains available at `portaldalegislacao-classico.presidencia.gov.br` and the old `planalto.gov.br/ccivil_03` URLs; both are updated together, and canonical act URLs were preserved.
The new portal provides article-level anchors, structured schema.org Legislation metadata, and an `llms.txt`; at launch it had no search interface and no bulk offline download, while the classic portal retained search.
Act pages present original and compiled texts for many acts, with links to later amending and related acts.
The compiled text incorporates express amendments and carries editorial annotations such as "(Redação dada pela Lei ...)", "(Incluído pela ...)", "(Revogado ...)", "(Vide ...)", and "Vigência"; superseded text may appear struck through.
The portal also publishes update round information and a Resenha Diária linking acts published in the DOU.

**Editorial status and limits.**
The compiled text is an official-origin compilation, not enacted text and not a Legal change.
The portal does not generally assert that an act is in force; it reports when an act is revoked and defers legal conclusions, and it warns that its texts do not replace the DOU.
Compilation is maintained by a human team in update rounds and may lag, omit later changes, or contain transcription errors.
The portal compiles acts signed by the President and published in the DOU; it is not a complete source for every federal normative act, and its historical pages are transcriptions rather than certified facsimiles.
The original/compiled distinction makes it useful for discovery, external identifier mapping, and cross-checking, but not as the sole authority for an authoritative Text version or Legal change.

### 2.3 Portal normas.leg.br — Congresso Nacional (Câmara and Senado)

**Operator and role.**
Portal normas.leg.br is a joint initiative of the Câmara dos Deputados and Senado Federal, launched in 2021, presenting an "evolução das normas" with structured compilation and a timeline.
It is an official congressional product, but it also warns that its text does not replace the DOU.

**Coverage and structured compilation.**
According to the portal's "Sobre" page, it offers structured compilation of constitutional norms (Constitution and ADCT), the Civil Code, the Code of Civil Procedure, and federal norms with force of law published from 2016; earlier federal norms with force of law are offered only as conventional compilation.
Senado's legislation page has presented the structured coverage as starting in 2019, so the exact starting boundary differs across official pages and must be tested against actual data.
The portal displays amendment, partial-veto, and concentrated constitutional-review annotations, and can show pending constitutional amendment proposals alongside the constitutional text.

**Identifiers and versions.**
The portal uses LexML URNs in query-string URLs and documents selectors for a date version (`@YYYY-MM-DD`), an interval (`@[start,end]`), and a part (`!art7`).
Its timeline and structured annotations are an editorial, derived presentation over compilation data, not a source of enacted changes.
The documented web URL scheme is useful for citation and cross-checking; the existence of internal API endpoints should not be assumed to be a stable contract without an official API document and versioning policy.

**Editorial status and limits.**
Structured compiled text is helpful for validating difflaw's own change graph and for detecting possible coverage gaps.
It is still compiled/derived material: its dates, annotations, and "versions" must not be imported as if they were authoritative enacted Text versions or Legal changes without tracing each change back to the official publication.
Its structured coverage is partial and recently introduced; historical federal law is largely conventional compilation only.

### 2.4 Câmara dos Deputados — Legislação Informatizada (LegIn) and open data

**Operator and role.**
The Câmara dos Deputados maintains the Sistema de Legislação Informatizada (LegIn), a database of federal norms and internal normative acts since the Imperial period.
It is a legislative-branch information system, not the official publisher.

**Contents and provenance value.**
LegIn records link a norm to:
- its "Publicação Original" text extracted from the DOU (or, for historical acts, from the Coleção de Leis do Brasil);
- an "Texto Atualizado" compilation in HTML/Office/PDF formats;
- a "Texto Digitalizado" drawn from the official Coleção de Leis do Brasil for older acts;
- DOU publication references (date, section, page, and edition; including extra editions);
- related acts such as veto messages, republication, retification, promulgation of vetoes, and originating propositions;
- a "Vide Normas" field for amendments, regulation, revocation, and related norms, plus editorial notes and a referential "Situação" field.

LegIn is therefore especially valuable as a provenance bridge: it exposes publication references, originating proposal links, and relationship metadata in one place, and its historical coverage reaches 1808.
Its "Texto Atualizado" compilations are editorial and expressly limited in the Câmara's own compilation manual: only express alterations are incorporated, revoked acts are not updated, and the "Situação" field is merely referential.
"Texto - Publicação Original" is a transcription/extraction, not a certified facsimile of the DOU.

**Access and limits.**
LegIn is exposed primarily through HTML pages and search, with individual files in HTML/DOC/PDF and digitised formats.
No documented bulk API for legislation texts was found; the Câmara open-data API and annual files cover legislative propositions, voting, authors, and related process data, not the full LegIn norm corpus.
The Câmara's historical Coleção de Leis do Brasil digitisation is useful for early federal acts, but scans and OCR/transcriptions require fidelity checks against page images.
LegIn pages can show multiple official artefacts for one norm (original, veto, republication, retification, veto override), which is valuable evidence that an ingestion model must keep these as distinct source artefacts.

**Proposal-phase relevance.**
Câmara open data (API v2 and annual CSV/JSON/XML/XLSX/ODS files) provides propositions, their authors, themes, tramitations, votes, and related data, with daily updates for many files.
That is a strong future source for the Proposal phase and Enactment links, but it is legislative-process data and does not establish enacted law authority.

### 2.5 Senado Federal — Dados Abertos Legislativos and legislation services

**Operator and role.**
The Senado Federal publishes open legislative data and a legislation service covering federal norms, proposition/matter texts, and congressional process data.
It is an official legislative-branch source, not the official publisher.

**Legislation data.**
The Senado Dados Abertos API exposes endpoints for federal legislation lists, norm detail by code or by type/number/year, and detail by LexML URN.
Records include the norm's identification, summary, signature date, DOU publication references, related amendment/revocation/regulation declarations by article, and links to the text at normas.leg.br.
The API supports JSON, XML, and CSV, requires no authentication, and is updated daily.
This makes it useful for external identifier mapping, publication-reference discovery, and checking the amendment graph against difflaw's records.

**Access constraints.**
The API documents rate limiting (more than 10 requests per second is subject to HTTP 429, and HTTP 503 may occur at high demand) and warns that several services are deprecated with `Link`, `Deprecation`, and `Sunset` headers as legislative systems are remodelled.
During this research, automated access also encountered an anti-bot challenge on a Senate-hosted LexML service.
Any client must expect evolving endpoints and should record API version, request URLs, retrieval time, and deprecation headers.

**Compiled editions and limits.**
The Senado also publishes compiled editions of the Constitution and legislation, including PDF/EPUB editions with differing licences (for example, a CC0 item in the Biblioteca Digital and a CC BY-NC-ND notice on a Livraria edition).
These are editorial editions, not the certified DOU; licensing and editorial status must be recorded per artefact.
The Senado's matter-text service is important for the future Proposal phase because it exposes original, substitute, and final texts and their URLs, but its services are also subject to the same deprecation and rate-limit caveats.

### 2.6 LexML Brasil

**Operator and role.**
LexML Brasil is a cooperative legal-information network led by the Senado Federal, with public bodies as providers across federal, state, and municipal spheres and across the three branches.
Its reference model separates works, expressions, manifestations, and versions, and defines the LexML URN identifier scheme; it also publishes a metadata search service following SRU.

**Coverage and what it provides.**
The LexML acervo contains metadata and links for legislation, legislative propositions, jurisprudence, and doctrine, with provider-specific coverage.
Its federal providers include the Câmara and Senado; its provider list also includes state assemblies, some municipal chambers, the Distrito Federal norms system, and various executive and judicial bodies.
LexML is not a full-text repository for most legal texts; it indexes metadata and points to provider URLs.
It supports persistent identification and discovery across spheres, and has also published Schema.org/Legislation metadata for federal norms in JSON-LD.

**Authority and limits.**
LexML URNs are valuable as external identifiers and citations, not as core identity or as proof of legal status.
Provider coverage is uneven and historical/state/municipal coverage is incomplete; some providers are not official publishers of the linked text.
Absence from LexML does not mean an act does not exist, and presence does not establish text fidelity or legal force.
The SRU service is XML-based, lacks a documented bulk dump, and may be behind anti-bot/WAF protection; metadata quality and link freshness must be checked per record.

### 2.7 State and municipal sources (later roadmap phases)

**State sources.**
Brazil has 26 states plus the Distrito Federal, each with its own constitution and legislation and its own official publication arrangements.
State laws and state constitutional amendments are published in state official gazettes (Diários Oficiais do Estado), maintained by state official presses or executive bodies, and state legislative assemblies maintain separate legislation databases.
There is no single national official source or mandatory format for state legislative data.
LexML shows that some states participate substantially (for example, Minas Gerais, São Paulo, Santa Catarina, Alagoas, Rondônia, Amazonas, and the Distrito Federal), but participation and completeness vary.
Secondary comparative studies report substantial heterogeneity across state assembly websites: many offer static PDF gazettes or limited search, few offer documented APIs, and some do not make legislation available at all.
These findings are time-bound and should be rechecked before any state onboarding; they support treating state sources as a per-entity assessment, not as one uniform adapter scraper.

**Municipal sources.**
There are 5,570 municipalities, each with an organic law and municipal legislation, published in municipal official gazettes or chamber portals.
The Querido Diário documentation describes the absence of a national standard for municipal gazettes and a wide variety of formats and structures: individual municipality gazettes, aggregated regional gazettes, fragmented act-by-act publication, text PDFs, and scanned image PDFs.
Querido Diário (Open Knowledge Brasil) scrapes and indexes municipal gazettes into TXT and offers an API, covering thousands of municipalities; it explicitly states that it is not official, has no partnership with publishing bodies, and that extraction can introduce formatting, table, image, and accent errors.
It is useful for discovery and as a lead to the original municipal gazette, never as the sole authority.
Any future municipal ingestion requires per-municipality source verification, explicit coverage declarations, and substantial OCR/scan handling.

### 2.8 Adjacent sources that should not be treated as authority

- **STF and court annotations.** The STF publishes annotated constitutional and infraconstitutional texts and jurisprudence; these include judicial interpretations and concentrated-review annotations, not enacted text. They are outside difflaw's enacted-history model unless a later adapter decision explicitly models them.
- **"Vide" annotations and editorial notes.** Compilations link to ADIs, regulations, and related norms; these are editorial signals, not Legal changes.
- **Resenha Diária and PUSH notifications.** Useful for monitoring newly published DOU acts and triggering captures, but not authoritative text.
- **Proposal databases.** Câmara and Senado proposition/matter systems are the right place for future Proposal records, but they are not enacted law and must stay in the proposal timeline.
- **Third-party legislation sites and repositories.** They may help locate artefacts or verify transcriptions, but cannot replace an Official source.

### 2.9 Source comparison summary

| Source | Role | Authority for authoritative records | Useful coverage | Access/formats | Main caution |
| --- | --- | --- | --- | --- | --- |
| DOU / Imprensa Nacional | Official publication | Yes: certified publication is the primary authority; open XML is not a substitute | Federal acts; DOU 1862–present; electronic access from 2000; XML 2020 onward | HTML, certified PDF, XML ZIPs, search, INLabs | Pre-1990 access migration; XML lacks dictionary; WAF/login/rate constraints |
| Portal da Legislação (Planalto) | Official Executive compilation | No; official-origin compiled text with editorial status | Federal acts from 1808; original and compiled texts; 80k+ acts | HTML, article anchors, schema.org metadata, no bulk download | Compilation lag/errors; not all federal acts; new portal migration in 2026 |
| normas.leg.br | Congressional structured compilation | No; derived editorial compilation | Constitution, ADCT, Civil Code, CPC; structured coverage of force-of-law norms from 2016 (or 2019 per another page) | Web, URN/date/part URL selectors | Partial coverage; editorial annotations are not Legal changes |
| Câmara LegIn / open data | Legislative database and process data | No; provides transcriptions, DOU references, relationships, proposals | Federal norms from 1808; propositions from 1934/1946 depending on type | HTML/DOC/PDF; open-data API/files | Updated texts are compiled; original text is transcription, not certified PDF |
| Senado Dados Abertos | Legislative metadata and process | No; metadata and links to compiled texts | Federal legislation and propositions/matters | JSON/XML/CSV API | Rate limits, deprecations, WAF; no authoritative text |
| LexML | Cooperative index and identifier network | No; URNs and metadata only | Federal/state/municipal legislation, proposals, other legal documents | SRU XML; URN links | Uneven providers; no bulk text; link freshness |
| Querido Diário | Civil-society municipal gazette index | No | Partial municipal gazette coverage | Web, API, TXT/PDF | Non-official, OCR/format errors, incomplete coverage |

## 3. Authority, provenance, versioning, and access assessment

### 3.1 Authority ladder and editorial status

For difflaw's purposes, authority should be assessed by source role and artefact type, not by the prestige of the portal:

1. **Enacted publication in the DOU** — certified DOU edition of an act is the primary evidence for the enacted text and publication facts.
   The original publication, a later official republication, and an official retification are distinct artefacts and dates.
   The DOU XML or HTML version can provide structured extraction, but the certified edition remains the authority when they differ.
2. **Official historical collection** — for acts before the DOU or available only through the Coleção de Leis do Brasil, the official historical collection is the primary historical source, subject to digitisation/OCR and edition caveats; the adapter must record the edition, page, scan quality, and whether extraction came from OCR or transcription.
3. **Official-origin compilations** — Planalto, normas.leg.br, Câmara "Texto Atualizado", Senado compiled editions.
   These are editorial products with an **Editorial status** such as official compiled or consolidated text, not enacted text.
   They can support discovery, external identifiers, cross-checking, and possibly a clearly labelled fallback Text version with explicit scope/completeness caveats, but they are not Legal changes and are not the primary authority.
4. **Official metadata and indexes** — LegIn metadata, Senado API, Câmara open data, LexML URNs and metadata.
   Useful for discovery, identifiers, relationship checks, and proposal provenance; not authority for text or legal effect.
5. **Third-party copies and aggregators** — discovery and verification support only; never the sole authority.

This hierarchy matters especially because official compilation disclaimers are explicit.
The Planalto portal says it is merely informative and does not replace the DOU; Câmara's compilation manual distinguishes compilation from consolidation; normas.leg.br warns that its text does not replace the DOU.
In difflaw terms, all such texts must carry their provenance, **Editorial status**, scope, and completeness caveats, and must not be presented as enacted law.

### 3.2 Publication, amendment, veto, and correction characteristics

Brazilian federal legislation has several official events that look similar in compiled sources but are legally and provenance-wise distinct:

- **Enactment/issuance and publication.** A law's signature date (or a constitutional amendment's promulgation date) is not necessarily its DOU publication date.
  Constitutional amendments are promulgated by the Mesa of the Câmara and Senado (Constituição, art. 60, § 3º) and then published in the DOU; Planalto and Câmara pages show both promulgation/signature and DOU publication references.
  Publication and enactment are provenance and Legal time facts that should stay separate.
- **Vigência and applicability.** Publication does not equal commencement.
  Brazilian law may have an express vigência clause, a vacatio legis, delayed effects, or no clause; the LINDB (Decreto-Lei nº 4.657/1942, art. 1) supplies a default period, and Lei Complementar nº 95/1998 and Decreto nº 12.002/2024 regulate drafting of vigência clauses.
  Some constitutional amendments lack express vigência clauses, and the boundary between promulgation, publication, and commencement can be debated; difflaw must preserve source-declared terms and multiple resolved assertions/ambiguity rather than choosing a single date.
- **Veto and veto override.** Partial or total veto messages are published separately, and later promulgation of vetoed provisions or override is another official act.
  LegIn examples show an act page listing original publication, veto, republication, retification, and promulgation of vetoes as separate DOU publication entries.
  These must be captured as distinct source artefacts and change/correction events, not flattened into a single compiled text.
- **Republicação and retificação.** Decreto nº 12.002/2024 distinguishes republication (where the published text did not correspond to the signed original) from retification (manifest slip in the published text), with provisions on partial corrections (arts. 73–74).
  The LINDB distinguishes corrections before a law enters into force (the period restarts from the new publication) from corrections to a law already in force (which are considered new law) (art. 1, §§ 3–4).
  Under difflaw's architecture, an **Official correction** is classified by the adapter as a Legal change or a non-legal correction; ingestion must not silently overwrite the earlier publication.
- **Compilation versus consolidation.** Planalto/Câmara "compilação" gathers amendments into a reference text without legal effect and is not consolidation.
  "Consolidação" under LC nº 95/1998, art. 13 is enacted through a law that integrates related laws into one diploma and expressly revokes incorporated laws; that is an enacted Legal instrument/change with explicit successor/predecessor relations, not difflaw's editorial activity.
  difflaw must not perform editorial consolidation, and must not turn a compilation into an enacted change.

### 3.3 Versioning and identifiers

No single official source provides a complete, stable, versioned identifier system for all Brazilian federal acts.

- **LexML URNs** are the most portable external identifier scheme (for example, `urn:lex:br:federal:constituicao:1988-10-05;1988` or `urn:lex:br:federal:lei:2011-11-18;12527`).
  They are widely used by normas.leg.br, Senado, Câmara, and LexML, but they are external identifiers and must be mapped with provenance, not used as core identity.
- **DOU publication references** (date, section, page, ordinary/extra/supplement edition) are essential citation and provenance facts even where no URN exists.
  They do not uniquely identify an instrument across amendments; they identify a publication event.
- **Portal and database identifiers** (Planalto URL/file names, Senado codes, Câmara LegIn identifiers, proposition numbers) are useful local mappings but can change or be remapped across systems and migrations.
- **No official per-provision persistent identity** was found in the official sources reviewed; difflaw's Provision identity remains intentionally internal and must not be derived from Brazilian numbering or labels.
  Brazilian acts do have strong structural conventions (artigo, parágrafo, inciso, alínea, item; LC nº 95/1998 and Decreto nº 12.002/2024), and editorial annotations record NR and amendment references, but these are adapter interpretation inputs, not ready-made core identities.

A future Brazilian adapter should maintain typed, versioned, provenance-bearing assertions for each external identifier and citation mapping, and should keep original Portuguese labels alongside any difflaw mapping.

### 3.4 Formats, access constraints, and source fragility

The source landscape is rich in human-readable material but weak in stable bulk authoritative text:

- The only bulk machine-readable official format is DOU XML, available from 2020 onward, monthly, without a published data dictionary and explicitly subordinate to the certified PDF.
- Older and pre-2020 acts are spread across certified PDFs, HTML pages, search interfaces, historical scans, and transcriptions in LegIn/Coleção de Leis.
- Planalto's new portal has structured metadata and article anchors but no bulk download and, at launch, no search; its classic portal remains necessary for search and old URLs.
- Senado APIs have rate limits, deprecation notices, and occasional anti-bot protection; Senado/Câmara/Planalto pages are not guaranteed machine-readable contracts for all acts.
- Imprensa Nacional services may present WAF/anti-bot challenges, require login for full INLabs access, or limit recent XML/PDF to a short window.
- LexML is metadata-only, provider-dependent, and has no documented bulk dump.
- Historical scans may have OCR errors, missing pages, damaged images, and old orthography; the historical library itself was under maintenance during this research.
- Official portal content may be updated asynchronously: the planalto compiled text, normas.leg.br timeline, LegIn updated text, and LexML metadata may disagree in date or content.
  Such disagreements are evidence to preserve, not noise to average away.

Any ingestion design should therefore assume source migration and access disruption, prefer an archival raw-artefact store plus reproducible parsing over live lookups, and treat every parsed record as traceable to a specific artefact and extraction run.

## 4. Recommended conceptual acquisition, normalisation, and provenance flow

The flow should follow `docs/architecture.md`: official sources feed the Brazilian adapter and source intake, which write authoritative records; derived reading services assemble Point-in-time views and Derived materializations.

### 4.1 Declare coverage and discover acts

Before capture, declare a bounded **Coverage** target: selected Legal instruments, Legal time range, and known gaps.

- For the first slice, start with the 1988 Constitution, its ADCT, all Emendas Constitucionais and Emendas Constitucionais de Revisão, and constitutional-text-equivalent acts recognised in official sources; then move to a declared, prioritised set of federal laws.
- Use LexML, Câmara/Senado metadata, Planalto lists, LegIn, and normas.leg.br to discover instruments and candidate publication events.
- Treat discovery sources as indexes, not authority. Record the discovery source, query, and date, and reconcile multiple discovery results against official publication references and URNs.
- Make incompleteness explicit from the start: a list of "all laws" from one index is not proof of complete coverage, and absence from an index is not evidence of repeal.

### 4.2 Capture and preserve raw source artefacts

For each act and publication event, retrieve and preserve:

- the official publication artefact as retrieved: certified DOU PDF where available, plus DOU XML/HTML when useful; historical scans or official historical collection volumes for older acts;
- exact source identity and location: publisher, URL, edition/date/section/page, edition type, provider or dataset version;
- capture metadata: retrieval time, HTTP headers/status, access method, account/rate-limit context, and checksum/hash;
- authenticity/integrity evidence: digital-signature verification result for certified PDFs, page-image quality/OCR confidence for scans, and warnings attached by the source;
- raw bytes for every artefact used, stored immutably and kept separate from extracted text.

Capture official compilations only as secondary artefacts: record their URL, retrieval date, editorial status, and purpose (validation, discovery, or labelled fallback).
Never replace a raw artefact with a normalised text; never silently overwrite an older capture when a portal updates its page; create a new capture/provenance record.
Respect access terms and polite rates; prefer documented bulk feeds for discovery and targeted certified-PDF retrieval for authority.

### 4.3 Classify source artefacts and editorial status

The Brazilian adapter should classify each artefact before extraction:

- **Source role:** official publication, official historical collection, official compilation, official metadata/index, or third-party index.
- **Artefact kind:** enacted act publication, constitutional amendment, veto message, promulgation of veto/override, republication, retification/errata, extra/supplement edition, compiled text, or metadata record.
- **Editorial status:** for example enacted text, official compiled/consolidated text, revised/republished text, official correction, or digitised historical transcription; the exact local vocabulary belongs to the Brazilian adapter and should preserve source labels such as "texto compilado", "texto atualizado", "republicação", and "retificação".
- **Scope and completeness:** whole act or bounded part; page set present or missing; annexes/tables present or absent; source-declared caveats.

Classification must be recorded as provenance on the record or mapping derived from the artefact; it must not be inferred solely from the hostname.

### 4.4 Extract structured content without editorial contamination

From the raw artefact, extract presentation-neutral legal content and structure into the core model:

- Identify the Legal instrument and act metadata (type, number, date, issuing body, perspective/issuer) while keeping original labels and external identifiers as provenance-bearing mappings.
- Extract the enacted text structure and content, preserving exact legal characters, headings, paragraphs, tables, annexes, notes, and footnotes.
- Keep page/image/XML locators back to the raw artefact for every extracted unit so that a Provision or text block can be traced to its source location.
- Separate editorial markup from legal text: struck-through prior text, "(Redação dada ...)", "(Incluído ...)", "(Revogado ...)", "(Vide ...)", thematic indexes, and editorial notes in compiled sources must not enter an enacted Text version as legal content.
- For amending acts, extract the instruction provisions and their references as source evidence for Legal changes and Change operations; treat operations as intent, never as authoritative text, and leave unresolved or ambiguous references representable.
- Preserve OCR/extraction uncertainty and source defects rather than silently correcting them; local token normalisation is limited to identifier matching as required by the architecture.

### 4.5 Create authoritative records from official publications

Create core records in the adapter and source-intake layer:

- **Legal instrument:** mint opaque internal identity; attach stacked, provenance-bearing external identifier assertions (LexML URN, DOU publication references, Planalto/LegIn/Senado identifiers) as mappings, not identity.
- **Text version:** create a Text version only from official published text (the act as published, or an official republished/corrected publication with its proper Editorial status and provenance); never synthesize a Text version from change instructions or from a compilation diff.
  A source-provided compiled text, if ever ingested, must carry explicit compiled editorial status, provenance, scope, and completeness caveats; it remains a secondary, caveated source text, not an enacted original.
- **Legal change:** create one or more Legal changes for each amending, revoking, suspending, commencing, or otherwise affecting enacted act, with source provenance (enacting instrument, instruction Provision references, issuing body, Official source, publication reference), targets as References against an explicit base version/time, optional Change operations, scope/completeness/certainty/condition qualifiers, and Declared temporal terms.
  Group changes by source instrument as a derived view; do not invent a core container.
- **Temporal assertions:** record issuance, publication, commencement, applicability, and cessation facts with provenance and resolution state; keep source-declared terms separate from adapter-resolved assertions.
  Do not let the core compute Brazilian legal time, and preserve multiple or conflicting resolutions, unknown values, and conditional/relative expressions.
- **Official corrections and republications:** preserve the original publication and the correction/republication as distinct artefacts and records; relate them with provenance; classify under the adapter's official-correction policy (Legal change versus non-legal correction); never overwrite history.
- **Provisions and lineage:** do not derive Provision identity from labels, paths, or text; record splits, merges, successor/re-enactment, and other lineage only when explicitly supported by source evidence and adapter rules, without false continuity.

### 4.6 Reconcile and validate against independent official evidence

Use other official sources as cross-checks, not as silent overrides:

- Compare Difflaw's parsed change graph and text against Planalto, normas.leg.br, LegIn, and Senado metadata; record both provenances for every mismatch or missing item.
- Treat an annotation in a compiled source (for example, a "(Vide ADI ...)" or a reference to a later law not present in the graph) as a lead to investigate, not as a Legal change.
- Check that all amending/revoking/commencing instruments referenced by official text or metadata are within declared coverage; if not, mark the gap and expose uncertainty in derived views.
- Separate core structural/conformance validation from Brazilian adapter/source validation; keep unresolved references, unknown effectivity, and conflicts representable.

### 4.7 Derive readings only downstream

Point-in-time views, Derived materializations, Diffs, and Change history are derived services over immutable Text versions and Legal changes.
They may assemble a coherent text state for a Query position from the original Text versions plus Legal changes, but the result is never a Text version and never authoritative law.
Every derived result must carry the selected sources, adapter/effectivity rules and assumptions, completeness, conflicts, and gaps.

### 4.8 Suggested initial scope and sequencing

- **Constitutional corpus first.** Capture the 1988 Constitution and ADCT as published in the DOU, every Emenda Constitucional and Emenda Constitucional de Revisão, and official constitutional-text-equivalent acts recognised by the adapter.
  Cross-check the enumeration and amendment graph against Planalto, normas.leg.br, Câmara, Senado, and LexML; use the cross-checks to find gaps, not to replace DOU capture.
- **Federal laws second.** Start with a declared, bounded corpus of high-value federal laws and their complete amendment chains from original publication through the declared end of coverage.
  Do not claim full federal-law coverage merely because all acts in an index were listed.
- **Expect mixed capture methods.** Recent acts can use prepared certified PDFs plus DOU XML/HTML from 2020 onward; older acts require certified-PDF search, historical scans, Coleção de Leis, and transcriptions.
  The plan should budget for manual/assisted verification and explicit unknown/uncovered records rather than assuming a complete automated archive exists.
- **Defer where the adapter needs doctrine first.** Provisional measures, veto/override chronology, official correction classification, and pre-1988 historical act types need explicit Brazilian adapter rules before ingestion is declared complete; they should not be silently folded into ordinary law ingestion.
- **State and municipal later.** Treat each state and municipality as a separate source-onboarding problem with its own declared coverage and gap register; do not assume LexML or Querido Diário provides authoritative complete text.

## 5. Risks and known gaps

| Risk or gap | Why it matters | Recommended handling |
| --- | --- | --- |
| Official compilations treated as enacted text | Planalto, normas.leg.br, and Câmara "Texto Atualizado" are editorial; they can lag, omit changes, or contain transcription errors and explicitly do not replace the DOU | Always label editorial status; keep DOU certified publication as primary; use compilations only for discovery/validation or clearly caveated fallback |
| DOU XML is not the certified edition | Open XML explicitly does not replace certified PDF; no data dictionary; XML only from 2020 onward | Capture certified PDFs for enacted authority; use XML as structured assist; verify differences; hash and version extraction |
| Pre-1990 and historical access gaps | Historical library was under maintenance; pre-1990 scans/OCR can have flaws; pre-1862 acts require Coleção de Leis | Record access failure and gaps; use official historical editions with page/image provenance; mark OCR uncertainty; do not fabricate coverage |
| Corrections and multiple publication events | Retification, republication, veto messages, veto override, extra editions, and supplements alter the publication record | Treat as distinct artefacts/records with provenance; classify corrections via adapter; never overwrite original publications |
| Veto and override ambiguity | Compiled text may show "(Vetado)" or later promulgated provisions without exposing the full event chain | Ingest veto, override, and resulting publications from DOU/metadata evidence; keep unresolved events visible |
| Temporal ambiguity | Promulgation, publication, commencement, vacatio legis, delayed applicability, retroactivity, and missing vigência clauses are distinct; constitutional amendment commencement can be disputed | Keep Declared temporal terms separate from Resolved temporal assertions; keep multiple/unknown/conditional resolutions; adapter owns rules |
| Compilation disagreement | Planalto, normas.leg.br, LegIn, Senado, and LexML may differ in coverage, dates, or amendment links | Cross-check and record conflicts with all provenances; never silently pick one; surface ambiguity in views |
| Editorial annotations mistaken for changes | "(Vide ...)", ADI/STF notes, thematic indexes, and "Situação" fields are editorial or referential | Exclude from enacted text; treat as leads; do not convert to Legal changes |
| Proposal versus enacted law boundary | Câmara/Senado systems mix proposals, process data, and enacted norms; future proposal ingestion could leak into enacted history | Keep Proposal timeline separate; use explicit Enactment links with provenance; never create enacted records from proposal data |
| Provisional measures and special regimes | MPs have distinct issuance, duration, conversion, and loss-of-efficacy rules; historical act types vary | Defer to explicit adapter change/temporal doctrine before including as complete coverage |
| Editorial consolidation temptation | difflaw must not perform editorial consolidation; compilations are not consolidation | Model enacted consolidation laws as Legal instruments/changes with lineage; never create an editorial "official" merged text in source intake |
| Third-party copies and aggregators | Querido Diário and other mirrors are non-official, partial, and may alter/extract text imperfectly | Use only for discovery/verification; require official artefact for authoritative records |
| State/municipal fragmentation | No uniform national official source; static PDFs, scans, missing search, and incomplete indexes | Per-entity onboarding, explicit coverage/gaps, OCR rigour; treat Querido Diário as discovery only |
| Access fragility and service churn | Portals migrate (new Planalto in Nov 2026), APIs deprecate (Senado Sunset headers), WAF/captcha and rate limits appear | Archive raw artefacts, pin API/adapter versions, polite retries, monitor migrations, do not rely on undocumented endpoints |
| Licensing and attribution | Portal terms differ (CC BY-ND notices, Portaria 130/2021 attribution and non-official label, CC0/CC BY-NC-ND editions) | Record terms and attribution with each artefact; preserve non-official disclaimers; avoid national emblems; legal review before redistribution |
| Coverage claimed from one index | Absence from Planalto, LexML, or an API list is not evidence of non-existence or repeal | Declare coverage sources and gaps; require explicit change/temporal evidence before reporting repeal or absence |

## 6. Recommended decisions and deferred questions

**Recommended for the Brazilian adapter and source intake:**

1. Use the certified DOU publication as the primary **Official source** for enacted federal text and publication facts; preserve the raw certified artefact and its metadata.
2. Treat Planalto, normas.leg.br, LegIn "Texto Atualizado", and Senado compiled editions as official-origin compilations with explicit **Editorial status**, not as enacted text or sources of Legal changes.
3. Use Câmara/Senado metadata, LegIn, and LexML URNs primarily for discovery, external identifier mappings, amendment-graph cross-checks, and future proposal/enactment links.
4. Capture every relevant publication event separately (original, veto, veto override, republication, retification, extra/supplement edition) and never overwrite prior captures.
5. Create **Text versions** only from official published text; never synthesise a Text version from change instructions; leave point-in-time assembly to derived reading services, which may produce a **Derived materialization**.
6. Model amendments as **Legal changes** from the amending acts, with instruction-provision provenance and optional **Change operations** as intent; resulting text authority always remains with a published **Text version**.
7. Keep **Declared temporal terms** separate from **Resolved temporal assertions**; preserve unresolved, conditional, conflicting, and multiple resolutions.
8. Reconcile against independent official compilations/metadata and surface conflicts, incompleteness, and gaps rather than resolving them silently.
9. Declare bounded coverage and start with the Constitution/ADCT and all constitutional amendments, then a declared federal-law corpus; treat state and municipal coverage as separate later onboarding.
10. Never use a third-party copy or aggregator as sole authority, and never perform editorial consolidation.

**Deferred to adapter design and later work:**

- Exact scope of "federal laws" for the first slice: ordinary, complementary, delegated, decree-laws, decrees, provisional measures, and historical types; which are in scope and in what order.
- Constitutional corpus composition and lineage: ADCT, Emendas Constitucionais de Revisão, constitutional-text-equivalent treaty acts, and any successor/predecessor relationships.
- Brazilian official-correction policy: when retification/republication is a Legal change versus a non-legal correction, and whether a corrected publication yields a new Text version or a correction record attached to an existing version.
- Temporal effectivity doctrine: commencement defaults, vacatio legis counting, retroactive effects, conditional/suspended effects, and provisional-measure regimes.
- Whether any official compiled text may be ingested as a caveated Text version for bootstrapping, and the exact editorial-status vocabulary and validation rules.
- External identifier and citation mappings: LexML URN, DOU publication reference, Planalto/LegIn/Senado identifiers, and local Portuguese structural labels.
- Proposal-phase sources: Câmara/Senado proposition and matter APIs, proposal versions, and Enactment links.
- State/municipal source-onboarding criteria and decision on whether/when to use Querido Diário or LexML for discovery only.
- Archival storage format, checksum/signature verification workflow, retention, and redistribution/attribution policy.

## 7. Primary sources

### Federal publication, DOU, and historical collections

- Decreto nº 9.215, de 29 de novembro de 2017 (publication of the DOU): <https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9215.htm>
- Imprensa Nacional — Base de Dados de Publicações do DOU: <https://www.in.gov.br/acesso-a-informacao/dados-abertos/base-de-dados>
- Imprensa Nacional — Publicações do DOU (base de dados): <https://www.in.gov.br/dados-abertos/base-de-dados/publicacoes-do-dou>
- Imprensa Nacional — Dados Abertos: <https://www.gov.br/imprensanacional/pt-br/acesso-a-informacao/dados-abertos>
- Imprensa Nacional — INLabs (experimental XML/PDF access): <https://inlabs.in.gov.br/> and <https://github.com/Imprensa-Nacional/inlabs>
- Imprensa Nacional — Diário Oficial da União search: <https://www.in.gov.br/consulta>
- Imprensa Nacional — Acervo digital da Biblioteca Machado de Assis and historical journals: <https://biblioteca.in.gov.br/web/dou> and <https://museu.in.gov.br/jornais-oficiais>
- Imprensa Nacional — Carta de Serviços ao Usuário (4th ed., 2022): <https://www.gov.br/imprensanacional/pt-br/arquivos/arquivos-acoes-e-programas/carta-servicos-usuario-2022.pdf/@@display-file/file>
- Planalto — Constituição da República Federativa do Brasil de 1988 (compiled text, example): <https://www.planalto.gov.br/ccivil_03/constituicao/constituicaocompilado.htm>
- Planalto — original DOU publication of the 1988 Constitution (example historical PDF): <https://www.planalto.gov.br/ccivil_03/constituicao/douconstituicao88.pdf>
- Portal de Dados Abertos — Imprensa Nacional organization page: <https://dados.gov.br/dados/organizacoes/visualizar/imprensa-nacional-in>
- Decreto nº 12.002, de 22 de abril de 2024 (elaboration, alteration, republication, retification): <https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2024/decreto/d12002.htm>
- Lei Complementar nº 95, de 26 de fevereiro de 1998 (drafting and alteration of laws): <https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp95.htm>
- Lei Complementar nº 107, de 26 de abril de 2001 (amends LC 95): <https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp107.htm>
- Decreto-Lei nº 4.657, de 4 de setembro de 1942 — LINDB: <https://www.planalto.gov.br/ccivil_03/decreto-lei/del4657compilado.htm>
- Constituição Federal de 1988 — art. 60 (constitutional amendment promulgation) and art. 62 (provisional measures): <https://www.planalto.gov.br/ccivil_03/constituicao/constituicaocompilado.htm>

### Presidency of the Republic — Portal da Legislação

- Novo Portal da Legislação: <https://portaldalegislacao.presidencia.gov.br/>
- Novo Portal da Legislação — "Saiba mais" (launch and update model): <https://portaldalegislacao.presidencia.gov.br/saibamais.html>
- Novo Portal da Legislação — Perguntas frequentes: <https://portaldalegislacao.presidencia.gov.br/pages/perguntas-frequentes.html>
- Novo Portal da Legislação — Fale conosco (informative character): <https://portaldalegislacao.presidencia.gov.br/pages/fale-conosco.html>
- Portal da Legislação — Legislação page (coverage and licence notice): <https://www.gov.br/planalto/pt-br/conheca-a-presidencia/biblioteca-da-pr/legislacao/legislacao>
- Portaria nº 130, de 23 de dezembro de 2021 (policy for use of Portal da Legislação content): <https://www.planalto.gov.br/ccivil_03/portaria/p130-21-ccivil.htm>
- Presidência da República — Serviço "Realizar pesquisa de legislação no Portal da Legislação" (REFFLEGIS coverage and service description): <https://www.gov.br/pt-br/servicos/pesquisa-de-legislacao-portal-da-legislacao>
- Emendas Constitucionais index (example of promulgation/publication references): <https://portaldalegislacao.presidencia.gov.br/ccivil_03/constituicao/emendas/emc/quadro_emc.htm>

### Congresso Nacional — normas.leg.br

- Portal normas.leg.br — Sobre (coverage, URN selectors, compilation): <https://normas.leg.br/sobre>
- Senado Federal — Legislação Federal page (compilation coverage): <https://www25.senado.leg.br/web/atividade/legislacao/legislacao-federal>
- Senado Federal — Constituição Federal page and editions: <https://www25.senado.leg.br/web/atividade/legislacao/constituicao-federal>
- Senado Notícias — launch of normas.leg.br (2021): <https://www12.senado.leg.br/noticias/materias/2021/10/04/senado-e-camara-lancam-portal-que-permite-consultar-leis-e-suas-alteracoes-ao-longo-do-tempo>
- Câmara dos Deputados — Notícia on normas.leg.br: <https://www.camara.leg.br/assessoria-de-imprensa/813343-camara-e-senado-lancam-portal-que-facilita-a-pesquisa-de-leis/>

### Câmara dos Deputados

- LegIn — Como pesquisar legislação: <https://www2.camara.leg.br/atividade-legislativa/legislacao/pesquisa/como-pesquisar>
- Câmara dos Deputados — Legislação portal: <https://www2.camara.leg.br/atividade-legislativa/legislacao>
- Câmara dos Deputados — Constituição Federal de 1988 page: <https://www2.camara.leg.br/atividade-legislativa/legislacao/constituicao1988>
- Câmara dos Deputados — Coleção de Leis do Império e da República: <https://www2.camara.leg.br/atividade-legislativa/legislacao/colecao-anual-de-leis>
- Câmara dos Deputados — LegIn examples showing publications, veto, republication, retification, and originating proposition:
  - Lei Complementar nº 227/2026: <https://www2.camara.leg.br/legin/fed/leicom/2026/leicomplementar-227-13-janeiro-2026-798657-norma-pl.html>
  - Lei nº 15.211/2025: <https://www2.camara.leg.br/legin/fed/lei/2025/lei-15211-17-setembro-2025-797997-publicacaooriginal-176498-pl.html>
  - Lei nº 15.097/2025 (norma page): <https://www2.camara.leg.br/legin/fed/lei/2025/lei-15097-10-janeiro-2025-796889-norma-pl.html>
- Câmara dos Deputados — Dados Abertos (API and files): <https://dadosabertos.camara.leg.br/> and <https://dadosabertos.camara.leg.br/swagger/api.html>
- Câmara dos Deputados — Legislação Informatizada (LEGIN) article: <https://e-legis.camara.leg.br/cefor/index.php/e-legis/article/view/125>
- Câmara dos Deputados — Manual de compilação da legislação brasileira (2nd ed., 2015): <https://bd.camara.gov.br/bd/handle/bdcamara/10009>
- Câmara dos Deputados — Biblioteca Digital, Leis do Império / Coleção das Leis do Brazil: <https://bd.camara.leg.br/bd/collections/a10e6602-cc29-4188-bc72-6fd4cd08630d/browse/title>

### Senado Federal

- Senado Dados Abertos — Swagger UI / legislative open-data API: <https://legis.senado.leg.br/dadosabertos/api-docs/swagger-ui/index.html>
- Senado Dados Abertos — Acervo do portal LexML: <https://www12.senado.leg.br/dados-abertos/legislativo/legislacao/acervo-do-portal-lexml>
- Senado Dados Abertos — Informações detalhadas de normas jurídicas: <https://www12.senado.leg.br/dados-abertos/legislativo/legislacao/informacoes-detalhadas-de-normas-juridicas-1>
- Senado Dados Abertos — Textos de matéria: <https://www12.senado.leg.br/dados-abertos/legislativo/projetos-e-materias/informacoes-detalhadas-de-projetos-e-materias/info/webservice-de-textos-de-materia>
- Senado Dados Abertos — Projetos e matérias: <https://www12.senado.leg.br/dados-abertos/legislativo/projetos-e-materias>
- Senado Federal — Constituição Federal compilation item (CC0 example): <https://www2.senado.leg.br/bdsf/handle/id/864911>

### LexML

- LexML — Descrição do Acervo (providers and coverage): <https://www.lexml.gov.br/desc_acervo.html>
- LexML — Projeto and documentation: <https://projeto.lexml.gov.br/>
- LexML — SRU search endpoint: <https://www.lexml.gov.br/busca/SRU>
- LexML — Modelo de Referência, LexML URN, XML Schema, Coleta de Metadados: <https://projeto.lexml.gov.br/documentacao/Parte-1-Modelo-de-Referencia.pdf>, <https://projeto.lexml.gov.br/documentacao/Parte-2-LexML-URN.pdf>, <https://projeto.lexml.gov.br/documentacao/Parte-3-LexML-XML-Schema.pdf/at_download/file>
- LexML — Análise comparativa das bases de dados de legislação estadual e distrital: <https://projeto.lexml.gov.br/arqs/PASSOS.pdf>
- Senado Dados Abertos — Acervo do portal LexML (SRU API documentation): <https://www12.senado.leg.br/dados-abertos/legislativo/legislacao/acervo-do-portal-lexml>

### State, municipal, and civil-society context

- Querido Diário — API pública documentation: <https://docs.queridodiario.ok.org.br/pt-br/latest/utilizando/api-publica.html>
- Querido Diário — Conheça o Querido Diário (municipal gazette formats and fragmentation): <https://docs.queridodiario.ok.org.br/pt-br/latest/entendendo/conheca.html>
- Querido Diário — Termos de uso e política de privacidade (non-official character, extraction caveats, coverage): <https://queridodiario.org.br/privacidade>
- Open Knowledge Brasil — Querido Diário project page: <https://ok.org.br/projetos/querido-diario/>
- "Informações da legislação nos websites das Assembleias Legislativas do Brasil: uma análise comparativa" (2023): <https://doi.org/10.5281/zenodo.13910477>
- "Governo Digital e Acesso à Informação: Análise da Transparência dos Diários Oficiais das Assembleias Legislativas do Brasil" (2026): <https://doi.org/10.55892/jrg.v9i20.3410>
- "Democracia em Formato JSON: As Assembleias Legislativas Estaduais do Portal ao Endpoint" (SciELO preprint, 2025): <https://doi.org/10.1590/scielopreprints.12275>
