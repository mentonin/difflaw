# Research: Should a legal code or legal corpus be a first-class object?

Research question Q6 for wayfinder ticket 02 (core domain vocabulary and object model).

This note surveys primary sources on codification, legal codes, collections and
complex works in legal-document standards, legal corpus linguistics, whole-of-code
change views, and rules-as-code abstractions.
It records findings and a recommended basis for an Architecture Decision Record
(ADR); it does not decide difflaw's final model.
Sources were accessed on 2026-12-29.

## 1. Scope and sources reviewed

The question is whether "legal code" or "legal corpus" should be a first-class object
in difflaw's core model, or whether the core should model individual instruments and
treat corpus-wide reading as a derived selection/view.

Options compared:

- **(a)** No first-class Code/Corpus entity yet; model individual instruments;
  corpus-wide reading is a derived selection/view.
- **(b)** A first-class collection/corpus object, separate from legal instruments.
- **(c)** Legal code as a distinct instrument type.
- **(d)** Editorial consolidated code as a first-class object.

Sources reviewed fall into five groups:

1. **Legal-document standards**:
   Akoma Ntoso 1.0 Part 1 and Part 2 ([Part 1](https://docs.oasis-open.org/legaldocml/akn-core/v1.0/os/part1-vocabulary/akn-core-v1.0-os-part1-vocabulary.html),
   [Part 2](https://docs.oasis-open.org/legaldocml/akn-core/v1.0/os/part2-specs/akn-core-v1.0-os-part2-specs.html));
   ELI ontology v1.5 ([ELI ontology](https://data.europa.eu/eli/ontology));
   LexML Brasil Parts 1–3 ([Part 1](https://projeto.lexml.gov.br/documentacao/Parte-1-Modelo-de-Referencia.pdf),
   [Part 2](https://projeto.lexml.gov.br/documentacao/Parte-2-LexML-URN.pdf),
   [Part 3](https://projeto.lexml.gov.br/documentacao/Parte-3-XML-Schema.pdf/at_download/file));
   USLM User Guide ([USLM User Guide](https://github.com/usgpo/uslm/blob/main/USLM-User-Guide.md));
   legislation.gov.uk data model and changes documentation
   ([overview](https://legislation.github.io/data-documentation/model/overview.html),
   [legislation model](https://legislation.github.io/data-documentation/model/legislation.html),
   [effects](https://legislation.github.io/data-documentation/model/effects.html),
   [Changes to Legislation](https://www.legislation.gov.uk/changes));
   LegalRuleML 1.0 ([OASIS Standard](https://docs.oasis-open.org/legalruleml/legalruleml-core-spec/v1.0/os/legalruleml-core-spec-v1.0-os.html));
   FRBRoo 2.4 ([IFLA](https://www.ifla.org/wp-content/uploads/2019/05/assets/cataloguing/FRBRoo/frbroo_v_2.4.pdf)).
2. **Official legal and government sources on codification/consolidation**:
   Brazil, Lei Complementar 95/1998 ([Planalto](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp95.htm)),
   CLT, Decreto-Lei 5.452/1943 ([Planalto](https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm)),
   Código Civil, Lei 10.406/2002 ([Planalto](https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm));
   United States Code, 1 U.S.C. § 204 ([OLRC](https://uscode.house.gov/us/usc/t1/s204/)),
   Office of the Law Revision Counsel on positive law codification ([OLRC](https://uscode.house.gov/codification/legislation.html)),
   classification ([OLRC](https://uscode.house.gov/about_classification.html)),
   and classification tables ([OLRC](https://uscode.house.gov/classification/tables.html));
   EU EUR-Lex pages on [codification](https://eur-lex.europa.eu/EN/legal-content/glossary/codification.html),
   [consolidation](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=LEGISSUM%3Aconsolidation),
   and [consolidated texts](https://eur-lex.europa.eu/collection/eu-law/consleg.html);
   France, [Guide de légistique](https://www.legifrance.gouv.fr/contenu/Media/files/autour-de-la-loi/guide-de-legistique/guide_legistique_2026.pdf)
   and [Légifrance consolidation note](https://www.legifrance.gouv.fr/contenu/en-tete/informations-de-mises-a-jour);
   UK Law Commission Report No 366 ([report](https://assets.publishing.service.gov.uk/media/5a80a17340f0b62305b8c414/57148_Law_Comm_366_V1_Eng_Web.pdf));
   [legislation.gov.uk help](https://www.legislation.gov.uk/help).
3. **Corpus linguistics and legal-corpus research**:
   EAGLES corpus typology ([definition](https://www.ilc.cnr.it/EAGLES96/corpintr/node13.html),
   [report](https://www.ilc.cnr.it/EAGLES96/corpustyp/corpustyp.html));
   TEI P5 Guidelines chapters [2](https://www.tei-c.org/release/doc/tei-p5-doc/en/html/HD.html),
   [4](https://www.tei-c.org/release/doc/tei-p5-doc/en/html/DS.html),
   [16](https://www.tei-c.org/release/doc/tei-p5-doc/en/html/CC.html);
   Biber, "Representativeness in Corpus Design" (1993), [DOI](https://doi.org/10.1093/llc/8.4.243);
   Goldfarb, "The Use of Corpus Linguistics in Legal Interpretation" (2021), [DOI](https://doi.org/10.1146/annurev-linguistics-050520-093942);
   Mouritsen, "Corpus Linguistics in Legal Interpretation" (2017), [DOI](https://doi.org/10.14762/jll.2017.067);
   Chalkidis et al., MultiEURLEX (2021), [DOI](https://doi.org/10.18653/v1/2021.emnlp-main.559).
4. **Rules-as-code / law-as-code**:
   OECD, *Cracking the Code: Rulemaking for humans and machines* (2020), [DOI](https://doi.org/10.1787/3afe6ba5-en);
   OpenFisca documentation ([architecture](https://openfisca.org/doc/architecture.html),
   [parameters](https://openfisca.org/doc/key-concepts/parameters.html),
   [what OpenFisca will not do](https://openfisca.org/doc/index.html));
   Merigoux, Chataing and Protzenko, "Catala: a programming language for the law" (2021), [DOI](https://doi.org/10.1145/3473582);
   LegalRuleML 1.0 (above).
5. **Conceptual model for works and aggregates**:
   FRBRoo F15 Complex Work and R10 has member ([IFLA](https://www.ifla.org/wp-content/uploads/2019/05/assets/cataloguing/FRBRoo/frbroo_v_2.4.pdf)).

## 2. How the sources use "code", "corpus", "collection", and complex works

### 2.1 "Code" names at least four different things

**A single enacted instrument styled as a code (Brazil; US positive-law titles;
UK codification Acts).**
In Brazil, the Civil Code is an ordinary statute: Lei 10.406/2002 "Institui o Código Civil"
([Planalto](https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm)).
Lei Complementar 95/1998 explicitly exempts "codificações" from its one-object-per-law
rule ([LC 95/1998, art. 7º, I](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp95.htm)).
LexML likewise lists "Código Civil" and "Código de Defesa do Consumidor" as
alternative names (aliases) for individual documents, and its worked CDC example
uses Lei 8078/1990 as one norm
([LexML Part 2 §5.2, §12.4](https://projeto.lexml.gov.br/documentacao/Parte-2-LexML-URN.pdf)).
The CLT is a further variant: Decreto-Lei 5.452/1943 "Aprova a Consolidação das Leis
do Trabalho", an enacted consolidation that has since been amended like a code
([Planalto](https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm)).
In the US, a positive-law title "is itself a Federal statute"; the OLRC reports 27
positive-law titles
([OLRC, Positive Law Codification](https://uscode.house.gov/codification/legislation.html)).
The UK Law Commission's report on Welsh law describes a "code" it recommends as an
Act of the National Assembly that would be the only statement of primary legislation
on a topic
([Law Commission No 366, §§2.9–2.19](https://assets.publishing.service.gov.uk/media/5a80a17340f0b62305b8c414/57148_Law_Comm_366_V1_Eng_Web.pdf)).

**A subject-matter compilation that is only partly enacted, or wholly editorial
(United States Code as a whole; Brazil's "Consolidação da Legislação Federal").**
The U.S. Code contains general and permanent laws organized into titles;
USLM models one document per title or appendix (`<uscDoc>`), and distributes the
whole Code as one XML file per title plus a zip of the entire Code
([USLM User Guide §6.2, §16.1–16.2](https://github.com/usgpo/uslm/blob/main/USLM-User-Guide.md)).
A positive-law title is a statute, but a non-positive-law title "is an editorial
compilation of Federal statutes". Under 1 U.S.C. § 204, non-positive titles are
prima facie evidence of the law while positive-law titles are legal evidence
([OLRC](https://uscode.house.gov/codification/legislation.html);
[1 U.S.C. § 204](https://uscode.house.gov/us/usc/t1/s204/);
[USLM User Guide §16.3](https://github.com/usgpo/uslm/blob/main/USLM-User-Guide.md)).
Thus the whole Code has mixed legal status: it is not one instrument, and its
collection-level authority cannot be summarised as "enacted" or "editorial".

Brazil's LC 95/1998 treats codification and consolidation as a national programme:
federal laws are gathered into "codificações e consolidações" forming in their
entirety the "Consolidação da Legislação Federal" (art. 13), updated each legislature
(art. 15). Its art. 13 § 1º defines an enacted consolidation as the integration of all
laws on a subject into a single legal diploma, with formal repeal of the incorporated
laws, without changing their reach or interrupting their normative force
([LC 95/1998, arts. 13–15](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp95.htm)).
At the same time, Planalto publishes a "Texto compilado" of individual laws with the
disclaimer "Este texto não substitui o publicado no D.O.U."
([LC 95/1998](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp95.htm);
[CLT](https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm);
[Código Civil](https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm)).
So "consolidação" in Brazilian law can mean an enacted new diploma, while the
publisher's compiled text is an editorial convenience.

**A thematic container whose parts come from several different instruments
(France).**
The French Guide de légistique says codification creates "un document unique dans un
domaine du droit, le code, composé d'une partie législative et d'une partie
réglementaire", and that adopted code provisions have force of law and replace prior
laws, which are repealed
([Guide de légistique, §1.4.2](https://www.legifrance.gouv.fr/contenu/Media/files/autour-de-la-loi/guide-de-legistique/guide_legistique_2026.pdf)).
A French code is not necessarily one act: its legislative part may be adopted by
ordonnance and its regulatory part by décret, and the Guide distinguishes the
legislative and regulatory parts of a code
([Guide de légistique, §1.4.2](https://www.legifrance.gouv.fr/contenu/Media/files/autour-de-la-loi/guide-de-legistique/guide_legistique_2026.pdf)).
Separately, French "consolidation" is only a presentation technique: Légifrance says
it integrates successive modifications "dans un acte unique, sans valeur officielle",
article by article and taking entry into force into account
([Légifrance, Informations de mises à jour](https://www.legifrance.gouv.fr/contenu/en-tete/informations-de-mises-a-jour)).
The Guide's Légifrance section notes that Légifrance provides "Chronolégi" for
successive provision versions and "Comparaison" for visual modifications to an
article
([Guide de légistique, §1.4.1](https://www.legifrance.gouv.fr/contenu/Media/files/autour-de-la-loi/guide-de-legistique/2024_09_04_fiche_1.4.1_sources_documentaires_0.pdf)).

**An editorial/documentary consolidation with no legal effect (EU; France), or an
official revised text (UK).**
EUR-Lex states that consolidation combines an initial act with amendments and
corrections, but unlike codification "does not involve adopting a new legal act";
consolidated texts "are intended for use as documentation only" and "have no legal
effect", although they serve as a basis for codification
([EUR-Lex, Consolidation](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=LEGISSUM%3Aconsolidation);
[EUR-Lex, Consolidated texts](https://eur-lex.europa.eu/collection/eu-law/consleg.html)).
EU codification, by contrast, produces a single new act that goes through the normal
lawmaking process and replaces the acts codified
([EUR-Lex, Codification](https://eur-lex.europa.eu/EN/legal-content/glossary/codification.html)).
In the UK, "consolidation" is an enacted Act replacing provisions spread across
different statutes without changing the law's effect (at its narrowest), while
"codification" implies a comprehensive code intended to remain the single source for
its subject
([Law Commission No 366, §§2.6–2.19](https://assets.publishing.service.gov.uk/media/5a80a17340f0b62305b8c414/57148_Law_Comm_366_V1_Eng_Web.pdf)).
Legislation.gov.uk's revised versions are official revised text including applied
amendments and editorial material such as in-force information; the "statute book" is
"the totality of the statute law in force at any particular time"
([legislation.gov.uk data model](https://legislation.github.io/data-documentation/model/legislation.html);
[legislation.gov.uk help](https://www.legislation.gov.uk/help)).

**Implication.** "Code" is not one cross-jurisdictional legal object. It may be an
instrument, an editorial compilation with evidentiary effect, a container of parts
from multiple instruments, or a publisher's corpus. A core model that defines `Code`
as one entity would have to hide or override these differences.

### 2.2 "Corpus": a domain backdrop or a purpose-built sample, not a legal object

In legal standards, "corpus" is mostly descriptive background rather than a modelled
entity. ELI defines `LegalResource` as "A work in a legislative corpus", but the ELI
ontology contains no `Corpus` or `Code` class; its classes are `Work`, `Expression`,
`Manifestation`, `LegalResource`, `LegalResourceSubdivision`, `WorkSubdivision`,
`ComplexWork`, `Format`, agents, and related concepts
([ELI ontology v1.5](https://data.europa.eu/eli/ontology)).
EUR-Lex refers to acts "from the collection of secondary legislation, international
agreements and Founding Treaties" when describing its consolidation programme
([EUR-Lex, Consolidated texts](https://eur-lex.europa.eu/collection/eu-law/consleg.html)).
Legislation.gov.uk says a URI identifies an item "across our whole dataset", and
defines the statute book as the totality of statute law in force
([legislation model](https://legislation.github.io/data-documentation/model/legislation.html);
[help](https://www.legislation.gov.uk/help)).
These are collection-scope statements, not legal entity definitions.

Corpus linguistics gives a narrower, purpose-bound meaning. EAGLES defines a corpus as
"a collection of pieces of language that are selected and ordered according to
explicit linguistic criteria in order to be used as a sample of the language", and
explicitly distinguishes corpora from collections and archives whose texts need not be
selected, ordered or selected on linguistic criteria
([EAGLES, What is a corpus?](https://www.ilc.cnr.it/EAGLES96/corpintr/node13.html);
[EAGLES, Corpus Typology](https://www.ilc.cnr.it/EAGLES96/corpustyp/corpustyp.html)).
TEI P5 similarly treats a language corpus as a composite text whose components are
selected or structured according to conscious design criteria; a corpus may be closed
or open/monitoring, and `<teiCorpus>` provides corpus-level metadata separate from
each text's `<teiHeader>`, with a `<samplingDecl>` for selection rationale and methods
([TEI P5 ch. 16](https://www.tei-c.org/release/doc/tei-p5-doc/en/html/CC.html);
[ch. 4](https://www.tei-c.org/release/doc/tei-p5-doc/en/html/DS.html);
[ch. 2](https://www.tei-c.org/release/doc/tei-p5-doc/en/html/HD.html)).
Biber treats corpus construction as a design and sampling problem: defining the target
population, choosing stratified or proportional samples, and revising the design
iteratively
([Biber 1993](https://doi.org/10.1093/llc/8.4.243)).

Legal-corpus research uses "corpus" in the same sampling/dataset sense. Law and Corpus
Linguistics uses corpus analysis to provide evidence of ordinary meaning in statutory
interpretation, often drawing on general-language corpora rather than a code
([Goldfarb 2021](https://doi.org/10.1146/annurev-linguistics-050520-093942);
[Mouritsen 2017](https://doi.org/10.14762/jll.2017.067)).
Computational legal datasets are constructed research artifacts: MultiEURLEX comprises
65,000 EU laws in 23 languages with EUROVOC labels and chronological splits from
1958–2016
([Chalkidis et al. 2021](https://doi.org/10.18653/v1/2021.emnlp-main.559)).
A "legal corpus" is therefore either an informal label for a body of legal material or
a purpose-selected dataset; neither is a legal instrument with legal authority.

### 2.3 Collections and complex works: containers above works, not codes inside one work

**Akoma Ntoso: `documentCollection` is the explicit collection document type.**
Akoma Ntoso represents "documents which are collections of other independent
documents", each with its own identity and metadata; its examples include a bill
folder, an official gazette, an amendment list, and explicitly the U.S. Code:
"it is a `documentCollection` composed of various Titles of positive and non-positive
law"
([Akoma Ntoso Part 1 §4.2.1](https://docs.oasis-open.org/legaldocml/akn-core/v1.0/os/part1-vocabulary/akn-core-v1.0-os-part1-vocabulary.html)).
A collection has a collection structure and body and may include documents directly,
via components in the same file, or via external `documentRef` links, and may contain
interstitial text that belongs to no individual document
([Part 1 §6.2](https://docs.oasis-open.org/legaldocml/akn-core/v1.0/os/part1-vocabulary/akn-core-v1.0-os-part1-vocabulary.html)).
This is strong evidence that a collection is a useful *container* abstraction, but
Akoma Ntoso treats its members as autonomous works/expressions rather than merging
them into one legal act.

**ELI: `ComplexWork` is a temporal/derivative family, and subdivisions are separate.**
ELI `ComplexWork` is "Works that have other works as members. The members of a Complex
Work may constitute alternatives to or derivatives of other members... Typically the
members of the complex work represent the successive temporal versions of an act,
while the complex work represents the act independantly of one of its version"
([ELI ontology, `ComplexWork`](https://data.europa.eu/eli/ontology)).
ELI separates conceptual inclusion (`is_member_of`, for successive versions of an
abstract resource) from physical inclusion (`is_part_of`, for text included in an
Official Journal or an article included in a text), and models parts of one act with
`WorkSubdivision`/`LegalResourceSubdivision`
([ELI ontology, `is_member_of`, `is_part_of`, `WorkSubdivision`, `LegalResourceSubdivision`](https://data.europa.eu/eli/ontology)).
So a code's articles are subdivisions, not members of a ComplexWork; and ComplexWork
is not a code/collection class.

**LexML: `Documento Complexo` is the abstract identity of one norm over time.**
LexML derives from FRBRoo. Its three URN-addressable entities are the Documento
Complexo (F15 Work Complex), Documento Individual (F14 Individual Work), and fragment
(part of an individual document such as an article)
([LexML Part 2 §5.1](https://projeto.lexml.gov.br/documentacao/Parte-2-LexML-URN.pdf)).
The Documento Complexo is "o mais alto nível de abstração do modelo" and references
the document's content over time, without version or expression details; it is
"normalmente... a entidade referenciada pelo usuário quando da pesquisa de uma norma"
([LexML Part 2 §5.1](https://projeto.lexml.gov.br/documentacao/Parte-2-LexML-URN.pdf)).
LexML Part 1 quotes FRBRoo F15 Complex Work as representing a work's evolution in
time and/or works composed of other works
([LexML Part 1 §2.1.1](https://projeto.lexml.gov.br/documentacao/Parte-1-Modelo-de-Referencia.pdf)).
Thus LexML's "complex" concept is a temporal identity for one norm, not a multi-norm
code or corpus; and code names are aliases for that norm
([Part 2 §5.2](https://projeto.lexml.gov.br/documentacao/Parte-2-LexML-URN.pdf)).

**FRBRoo: complex-work membership is conceptual, not structural or curatorial.**
FRBRoo's F15 Complex Work scope note warns that the member relationship "is based on
the conceptual relationship, and should not be confused with the internal structural
parts of an individual expression", and that "an anthology for which only one version
exists is not a complex work"
([FRBRoo v2.4, F15](https://www.ifla.org/wp-content/uploads/2019/05/assets/cataloguing/FRBRoo/frbroo_v_2.4.pdf)).
Consequently, a single-act code with articles is a work with subdivisions, not a
complex work; a collection of independent enactments might be modelled via membership,
but that membership is conceptual (versions/derivatives), not a subject-matter
compilation plan.

**USLM and legislation.gov.uk do not define a code/collection entity.**
USLM's concrete `<uscDoc>` is a title or appendix of the U.S. Code; the whole Code is
distributed as separate title files plus a zip, with no whole-Code USLM root
([USLM User Guide §6.2, §16.2](https://github.com/usgpo/uslm/blob/main/USLM-User-Guide.md)).
Legislation.gov.uk models items/subdivisions, versions, and effects; it has no
legislation-code or corpus entity, and its "collections" (for example curated topic
collections) are browse selections
([overview](https://legislation.github.io/data-documentation/model/overview.html);
[Explore our collections](https://www.legislation.gov.uk/explore)).

**TEI provides a corpus container with corpus-level metadata.**
TEI's `<teiCorpus>` exists specifically for language corpora or "other collections of
encoded texts", with corpus-level `<teiHeader>` metadata distinct from each text's
metadata; `<group>` similarly groups texts regarded as a unit for some purpose
([TEI P5 ch. 4](https://www.tei-c.org/release/doc/tei-p5-doc/en/html/DS.html);
[ch. 16](https://www.tei-c.org/release/doc/tei-p5-doc/en/html/CC.html)).
This shows why a collection object can be useful for describing a selected body of
documents, but TEI is describing an encoding/research resource, not legal authority.

**LegalRuleML's "Collection" is metadata, not a legal corpus.**
LegalRuleML's Collection Design Pattern is for metadata collections such as
`AuthorityCollection`/`<Authorities>`, with set semantics; its `LegalSource` references
a source of norms, and its worked example treats a U.S. Code section as a source of
rules
([LegalRuleML 1.0, §5.9.1, §6.3](https://docs.oasis-open.org/legalruleml/legalruleml-core-spec/v1.0/os/legalruleml-core-spec-v1.0-os.html)).

### 2.4 Whole-of-code and multi-instrument change views are derived views over instruments

The surveyed systems provide corpus-wide reading/change features, but none models a
whole-code diff as an entity:

- **UK "Changes to Legislation"** provides searchable lists of changes made by all UK
  legislation enacted from 2002 to UK primary legislation, including repeals,
  amendments and other effects. It is generated from per-provision effect records;
  effects contain neither the amending text nor machine-readable application
  instructions, and link to the amending provision instead
  ([Changes to Legislation](https://www.legislation.gov.uk/changes);
  [effects](https://legislation.github.io/data-documentation/model/effects.html)).
- **US OLRC Classification Tables** show where recently enacted laws will appear in
  the Code and which Code sections have been amended, sorted by Public Law or by Code
  order. Classification is an editorial decision that does not affect a provision's
  meaning or validity
  ([Classification Tables](https://uscode.house.gov/classification/tables.html);
  [About Classification](https://uscode.house.gov/about_classification.html)).
- **France's Légifrance** offers Chronolégi (successive versions of provisions) and
  Comparaison (visual changes to an article), while its consolidated codes are updated
  article by article and rely on the Journal officiel for modifying texts
  ([Guide de légistique, §1.4.1](https://www.legifrance.gouv.fr/contenu/Media/files/autour-de-la-loi/guide-de-legistique/2024_09_04_fiche_1.4.1_sources_documentaires_0.pdf);
  [Légifrance updates](https://www.legifrance.gouv.fr/contenu/en-tete/informations-de-mises-a-jour)).
- **Brazil's LC 95/1998** provides a corpus-wide consolidation programme (arts. 13–15),
  producing enacted consolidation laws and periodic updates, not a corpus object
  ([LC 95/1998](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp95.htm)).
- **EUR-Lex** provides a searchable "Consolidated texts" section covering acts in a
  publisher-defined collection, with all versions of a specific act listed per act
  ([EUR-Lex](https://eur-lex.europa.eu/collection/eu-law/consleg.html)).

The common pattern is: item/instrument identity, per-item versions, and per-provision
change/effect records are modelled; corpus-wide change lists and point-in-time whole-code
views are queries or editorial products built from those records.

## 3. Comparison of the modelling options and trade-offs

| Option | Evidence for | Evidence against / risks | Assessment |
| --- | --- | --- | --- |
| **(a) No first-class Code/Corpus; individual instruments; corpus-wide reading as derived view** | Standards consistently model items/works/versions/provisions first (Akoma Ntoso Works/Expressions; ELI LegalResource/LegalExpression; LexML Documento Individual; USLM `<uscDoc>`; legislation.gov.uk items/versions). Whole-code change features are derived queries/lists (UK Changes, OLRC Classification Tables, Légifrance Chronolégi/Comparaison). Scope excludes editorial consolidation. Corpus in linguistics is a purpose-built sample, not a legal entity. | Users still need to browse/diff "the Civil Code" or a thematic code as a unit; some codes are multi-instrument containers (France) or mixed-authority collections (U.S. Code), so a view/selection concept is still needed outside the legal-object core. Risk of ad hoc grouping and no place to attach collection-level provenance. | Recommended for the core. Keeps legal authority attached to instruments/versions/provisions and treats grouping as a view/selection with explicit criteria and provenance. |
| **(b) First-class collection/corpus object (separate from instruments)** | Akoma Ntoso `documentCollection` explicitly represents collections of autonomous documents, including the U.S. Code, official gazettes and bill folders ([Part 1 §4.2.1, §6.2](https://docs.oasis-open.org/legaldocml/akn-core/v1.0/os/part1-vocabulary/akn-core-v1.0-os-part1-vocabulary.html)). TEI `<teiCorpus>` shows corpus-level metadata distinct from member texts. FRBRoo/ELI/LexML support aggregate membership. Useful for official code editions, gazettes, provenance of an ingested corpus, versioned membership, and interstitial text. | Collection membership and authority vary and are often editorial/publisher-defined, not legal ([OLRC](https://uscode.house.gov/codification/legislation.html); [EUR-Lex](https://eur-lex.europa.eu/collection/eu-law/consleg.html); [TEI ch. 16](https://www.tei-c.org/release/doc/tei-p5-doc/en/html/CC.html)). Boundaries are unstable (new laws, repeals, recodification); membership needs periods. Collection-level authority can be mixed (positive/non-positive titles; legislative/regulatory parts). Risks scope creep toward editorial consolidation (a difflaw non-goal) and treating a research corpus/selection as a legal object. | Not needed in the core now. If ever added, make it an explicit publication/selection container, not a legal instrument, with provenance, criteria, as-of dates, ordering, and non-authoritative status unless itself enacted. |
| **(c) Legal code as a distinct instrument type** | Some codes are enacted as one instrument: Brazil's Código Civil (Lei 10.406/2002) and CLT (enacted consolidation), positive-law U.S. Code titles, a UK codification Act. LC 95/1998 exempts codificações from the one-object rule. | Not universal: the U.S. Code as a whole is a collection of titles with mixed authority; French codes have legislative and regulatory parts from different acts; U.S. non-positive titles are editorial compilations; UK consolidation Acts and codes differ; "code" is also a publisher/collection label. Core would bake a jurisdiction-specific word into a universal type. | Reject as a core instrument type. Where a jurisdiction enacts a code as one instrument, it is an ordinary instrument with an adapter-local type/title label. |
| **(d) Editorial consolidated code as first-class object** | Official publishers provide consolidated/compiled texts that users actually read (Planalto "Texto compilado", Légifrance consolidated codes, EUR-Lex consolidated texts, legislation.gov.uk revised versions). They are distinct products with provenance and known editorial risks. | Their legal effect is not uniform: EU and French consolidation have no legal effect; Planalto compiled text does not replace the official gazette; U.S. non-positive titles have statutory prima facie effect; UK revised versions are official revised statute book. They are presentation/derivation artifacts, and difflaw explicitly excludes editorial consolidation beyond enacted changes. | Reject as a separate core Code entity. Model source-provided consolidated/revised text as a version/expression or derived view with explicit provenance and editorial status. |

### 3.1 Reading the option table against the research question

The evidence supports a distinction between **legal instruments** and **collections**.
A single code can be an instrument (Brazil's Civil Code; a positive-law U.S. Code title;
a future UK codification Act), but "the U.S. Code", "the French Civil Code" as a
thematic ensemble, a publisher's consolidated collection, and a research corpus are
not all instruments. They are containers or selections over instruments (or versions
of them). Conflating these categories under one `Code` or `Corpus` entity would force
the core to represent heterogeneous legal effects and editorial processes.

Option (a) fits the sources best. If a grouping capability is required, it should be
an explicit *selection/view* or a strictly separate *collection* concept, not a subtype
of legal instrument, and should carry its own provenance and authority flags.

## 4. Evidence-backed pitfalls

1. **"Code" is not a universal legal object.**
   Brazil's Código Civil is a law; the CLT is an enacted "Consolidação"; LC 95/1998
   distinguishes codificações from enacted consolidações; Planalto's "Texto compilado"
   is editorial. The U.S. Code contains both positive-law titles (statutes) and
   non-positive titles (editorial compilations with prima facie effect). French codes
   combine legislative and regulatory parts; EU consolidated texts have no legal
   effect, while EU codification is a new act. A universal `Code` entity would hide
   these differences
   ([LC 95/1998](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp95.htm);
   [Código Civil](https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm);
   [CLT](https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm);
   [OLRC](https://uscode.house.gov/codification/legislation.html);
   [1 U.S.C. § 204](https://uscode.house.gov/us/usc/t1/s204/);
   [Guide de légistique](https://www.legifrance.gouv.fr/contenu/Media/files/autour-de-la-loi/guide-de-legistique/guide_legistique_2026.pdf);
   [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=LEGISSUM%3Aconsolidation)).

2. **Do not reuse ComplexWork as the collection/code abstraction.**
   FRBRoo F15, ELI ComplexWork and LexML Documento Complexo are about conceptual
   families/versions/derivatives; FRBRoo explicitly says membership is not internal
   structural parts and an anthology with one version is not a complex work
   ([FRBRoo F15](https://www.ifla.org/wp-content/uploads/2019/05/assets/cataloguing/FRBRoo/frbroo_v_2.4.pdf);
   [ELI ComplexWork](https://data.europa.eu/eli/ontology);
   [LexML Part 2 §5.1](https://projeto.lexml.gov.br/documentacao/Parte-2-LexML-URN.pdf)).
   Akoma Ntoso uses a separate `documentCollection` for collections of independent
   documents
   ([Part 1 §4.2.1, §6.2](https://docs.oasis-open.org/legaldocml/akn-core/v1.0/os/part1-vocabulary/akn-core-v1.0-os-part1-vocabulary.html)).
   The words "complex" and "collection" point at different relationships.

3. **Do not conflate consolidation, codification, compilation, and revision.**
   Brazil's enacted consolidação creates a new diploma and formally repeals
   incorporated laws; UK consolidation is an Act with unchanged legal effect; EU
   codification is a new act while EU consolidation is documentation only with no legal
   effect; French consolidation has no official value; Planalto's compiled text does
   not replace the official gazette
   ([LC 95/1998](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp95.htm);
   [Law Commission No 366](https://assets.publishing.service.gov.uk/media/5a80a17340f0b62305b8c414/57148_Law_Comm_366_V1_Eng_Web.pdf);
   [EUR-Lex Codification](https://eur-lex.europa.eu/EN/legal-content/glossary/codification.html);
   [EUR-Lex Consolidation](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=LEGISSUM%3Aconsolidation);
   [Légifrance updates](https://www.legifrance.gouv.fr/contenu/en-tete/informations-de-mises-a-jour);
   [Planalto](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp95.htm)).

4. **"Editorial" is not a synonym for "non-authoritative".**
   U.S. non-positive-law titles are editorial compilations yet are prima facie evidence
   under 1 U.S.C. § 204; UK revised legislation is official revised text maintained by
   an editorial team; EU and French consolidated texts are documentary and have no
   legal effect
   ([OLRC](https://uscode.house.gov/codification/legislation.html);
   [1 U.S.C. § 204](https://uscode.house.gov/us/usc/t1/s204/);
   [legislation model](https://legislation.github.io/data-documentation/model/legislation.html);
   [EUR-Lex](https://eur-lex.europa.eu/collection/eu-law/consleg.html);
   [Légifrance updates](https://www.legifrance.gouv.fr/contenu/en-tete/informations-de-mises-a-jour)).
   Provenance/authority needs to be explicit per source/version rather than a binary
   official/editorial label.

5. **Corpus boundaries are analytical or editorial, not fixed by law.**
   Corpus-linguistic definitions require explicit selection criteria and sampling
   design, and allow open/closed corpora
   ([EAGLES](https://www.ilc.cnr.it/EAGLES96/corpintr/node13.html);
   [TEI ch. 16](https://www.tei-c.org/release/doc/tei-p5-doc/en/html/CC.html);
   [Biber 1993](https://doi.org/10.1093/llc/8.4.243)).
   Legal collections are also curated or scope-limited: the U.S. Code contains only
   general and permanent laws; legislation.gov.uk holds a partial dataset and updates
   revised versions over time; EU consolidated texts cover a publisher-defined
   collection
   ([USLM §16.1](https://github.com/usgpo/uslm/blob/main/USLM-User-Guide.md);
   [what we hold](https://legislation.github.io/data-documentation/what-we-have.html);
   [EUR-Lex](https://eur-lex.europa.eu/collection/eu-law/consleg.html)).
   A `Corpus` entity would need versioned selection criteria and provenance, and would
   still not be a legal source.

6. **Recodification and consolidation can break naive code-continuity.**
   A new Brazilian Código Civil (Lei 10.406/2002) revoked the 1916 code; an enacted
   consolidação replaces prior laws and formally repeals them; EU codification replaces
   the acts codified
   ([Código Civil](https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm);
   [LC 95/1998](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp95.htm);
   [EUR-Lex Codification](https://eur-lex.europa.eu/EN/legal-content/glossary/codification.html)).
   A collection header such as "Civil Code" can persist while the underlying instrument
   is replaced. Model successor/predecessor relations between instruments rather than
   assuming stable collection membership or work identity.

7. **Collection-level authority can be mixed.**
   Akoma Ntoso's own U.S. Code example says a `documentCollection` is composed of
   titles of positive and non-positive law
   ([Akoma Ntoso Part 1 §4.2.1](https://docs.oasis-open.org/legaldocml/akn-core/v1.0/os/part1-vocabulary/akn-core-v1.0-os-part1-vocabulary.html)),
   and French codes contain legislative and regulatory parts
   ([Guide de légistique](https://www.legifrance.gouv.fr/contenu/Media/files/autour-de-la-loi/guide-de-legistique/guide_legistique_2026.pdf)).
   A collection cannot safely carry one homogeneous legal status.

8. **Whole-of-code change views inherit editorial delays and incompleteness.**
   Legislation.gov.uk effects are editorial records; the site notes outstanding
   changes and that some effects are not yet applied, and effects lack amending text
   and machine-readable instructions
   ([effects](https://legislation.github.io/data-documentation/model/effects.html);
   [help](https://www.legislation.gov.uk/help)).
   Légifrance notes consolidation delays and possible transcription errors and directs
   users to the Journal officiel
   ([Légifrance updates](https://www.legifrance.gouv.fr/contenu/en-tete/informations-de-mises-a-jour)).
   OLRC classification is an editorial decision that does not affect validity
   ([About Classification](https://uscode.house.gov/about_classification.html)).
   Any corpus-wide diff must expose these provenance/completeness caveats.

9. **Rules-as-code is a different abstraction and does not supply a corpus model.**
   The OECD describes Rules as Code as creating an official machine-consumable version
   of rules (laws and regulations) alongside human-readable rules
   ([OECD 2020](https://doi.org/10.1787/3afe6ba5-en)).
   OpenFisca country packages model rules as Parameters, Variables and Entities;
   parameters are dated values with legislative references, and OpenFisca explicitly
   says it does not do magical legislation parsing or textual comparisons
   ([architecture](https://openfisca.org/doc/architecture.html);
   [parameters](https://openfisca.org/doc/key-concepts/parameters.html);
   [what OpenFisca will not do](https://openfisca.org/doc/index.html)).
   Catala maps legal paragraphs to formal scopes and rules (for example 27 articles of
   the French Social Security Code in 6 scopes), not to a code/corpus object
   ([Catala 2021](https://doi.org/10.1145/3473582)).
   LegalRuleML's "Collection" is a metadata collection, and `LegalSource` points to a
   norm source such as a U.S. Code section
   ([LegalRuleML §5.9.1, §6.3](https://docs.oasis-open.org/legalruleml/legalruleml-core-spec/v1.0/os/legalruleml-core-spec-v1.0-os.html)).
   Rules-as-code tools address executable rule semantics; difflaw addresses textual
   legal documents and their changes, so RaC does not argue for a first-class
   Code/Corpus entity.

10. **"Corpus" in legal interpretation is a linguistic sample, not a body of enacted
    law.**
    Law and Corpus Linguistics uses corpus evidence to assess ordinary meaning, often
    from general-language or historical corpora, and discusses corpus design and
    representativeness
    ([Goldfarb 2021](https://doi.org/10.1146/annurev-linguistics-050520-093942);
    [Mouritsen 2017](https://doi.org/10.14762/jll.2017.067);
    [EAGLES](https://www.ilc.cnr.it/EAGLES96/corpintr/node13.html);
    [Biber 1993](https://doi.org/10.1093/llc/8.4.243)).
    Using "corpus" as a core legal-object term would import a sampling concept into a
    model of legal authority.

## 5. Implications for difflaw and recommended basis for an ADR

difflaw's scope is reading legal code as textual diffs, with non-goals of legal advice,
case law/doctrine, legislative authoring, commentary, and editorial consolidation
beyond enacted legal changes. The evidence points to a clear separation:

- **Core model individual instruments.** The primary legal object is the abstract
  legal instrument (for example a law, decree, code-enacted-as-law), with versions/
  expressions, provisions/subdivisions, and changes/effects as in the prior standards
  research. Where a jurisdiction enacts a code as one instrument (Brazil's Civil Code
  or CLT; a positive-law U.S. Code title; a UK codification Act), it is just an
  instrument with adapter-local type/title labels. Do not make `Code` a core instrument
  type.
- **Treat a legal code/corpus as a selection or view, not a core legal entity.**
  "The U.S. Code", "the French Civil Code" as a thematic set, a publisher's code
  edition, and a research corpus are collections/selections over instruments and
  versions. A view can carry a display title, selection criteria (jurisdiction,
  instrument types, subject plan, date), ordering, source/publisher, as-of date, and
  completeness/provenance flags, while remaining explicitly non-authoritative as a
  collection. Corpus-wide diffs are derived by comparing selected instruments/provisions
  across time using the underlying versions and changes, not by diffing a stored
  corpus object.
- **Reject (c) and (d) for the core.** Option (c) would impose a legal-system-specific
  label and misrepresent mixed-authority compilations. Option (d) would make a
  presentation/editorial artifact a legal object, contrary to the non-goal; where a
  source provides an official or editorial consolidated text, represent it as a
  version/expression (or derived view) with explicit provenance/status (for example
  enacted, official revised/compiled, documentary consolidated) rather than as a new
  Code entity.
- **Defer, but define the path for, option (b).** If a later requirement demands
  persistent collection identity with versioned membership, collection-level record
  metadata, interstitial collection text, or official code-edition provenance (as in
  Akoma Ntoso `documentCollection` or TEI `<teiCorpus>`), add a separately named
  `Collection` (not `Code` or `Corpus`) at that time. It must be explicitly a
  publication/selection container, distinct from `LegalInstrument`, with membership
  periods, ordering, criteria, and authority/provenance flags; collection-level
  authority may be mixed and must not be assumed to be enacted.

**Proposed ADR basis.**

- **Decision:** difflaw's core model has no first-class `LegalCode` or `Corpus` entity.
  It models individual legal instruments, their versions/expressions, provisions/
  subdivisions, and changes/effects. Code/corpus-wide reading and diffing are derived
  selections/views over those objects, with explicit selection criteria, provenance,
  and completeness flags.
- **Context:** "Code" and "consolidation" have materially different legal meanings
  across Brazil, the US, France, the UK and the EU; standards model collections
  separately from works or as temporal aggregates, not as a universal code class;
  corpus in linguistics is a purpose-bound sample; whole-code change features in
  production systems are derived queries/editorial products; difflaw excludes editorial
  consolidation.
- **Consequences:** a smaller, legal-system-independent core with authority attached
  to instruments/versions/provisions; adapter mappings must supply code aliases, type
  labels, and display plans (for example LexML aliases, U.S. title order, French code
  plans) as view configuration; the product must make selection boundaries and
  provenance visible when showing corpus-wide diffs; a future `Collection` extension
  remains possible without changing instrument identity.
- **Revisit triggers:** a concrete requirement for persisted, versioned official
  collections with membership history, collection-level metadata/interstitial text,
  or collection-level legal effects; or a product requirement to diff a published
  multi-instrument code edition as a first-class object. If triggered, adopt option
  (b) as a separate `Collection`, not as `LegalCode`/`Corpus`.

**Open questions for the main agent and GLOSSARY:**

- What is the canonical core term for the individual legal object (for example
  "instrument" or "legal instrument") and how should adapter-local labels such as
  "Código", "Lei", "Code" map to it?
- Should difflaw's vocabulary avoid "corpus" entirely in the core and use "collection"
  or "selection/view" for derived groupings? The corpus-linguistics literature and the
  standards' usage suggest yes.
- How should source-provided official consolidated/revised texts be represented: as a
  version/expression with a provenance/status flag, or as a derived view? This note
  finds both patterns in the sources and leaves the concrete model choice to the
  domain-model ticket.
- How should an enacted consolidation or new code that replaces prior instruments
  (CLT/LC 95 consolidação, 2002 Civil Code, EU codification, UK consolidation Act) be
  linked to its predecessors so that code-level diff views can cross the replacement?
  Successor/predecessor instrument relations are needed; naive collection membership
  is not sufficient.

## 6. Primary sources

Standards and ontologies:

- Akoma Ntoso Version 1.0 Part 1: XML Vocabulary (OASIS Standard, 29 August 2018):
  <https://docs.oasis-open.org/legaldocml/akn-core/v1.0/os/part1-vocabulary/akn-core-v1.0-os-part1-vocabulary.html>
- Akoma Ntoso Version 1.0 Part 2: Specifications (OASIS Standard, 29 August 2018):
  <https://docs.oasis-open.org/legaldocml/akn-core/v1.0/os/part2-specs/akn-core-v1.0-os-part2-specs.html>
- ELI ontology v1.5 (Publications Office of the European Union):
  <https://data.europa.eu/eli/ontology>
- ELI — EU Vocabularies (Publications Office of the European Union):
  <https://op.europa.eu/en/web/eu-vocabularies/eli>
- LexML Brasil Part 1 — Modelo de Referência:
  <https://projeto.lexml.gov.br/documentacao/Parte-1-Modelo-de-Referencia.pdf>
- LexML Brasil Part 2 — LexML URN:
  <https://projeto.lexml.gov.br/documentacao/Parte-2-LexML-URN.pdf>
- LexML Brasil Part 3 — LexML XML Schema:
  <https://projeto.lexml.gov.br/documentacao/Parte-3-XML-Schema.pdf/at_download/file>
- USLM User Guide (US GPO / Office of the Law Revision Counsel):
  <https://github.com/usgpo/uslm/blob/main/USLM-User-Guide.md>
- Legislation.gov.uk data reuse documentation — overview:
  <https://legislation.github.io/data-documentation/model/overview.html>
- Legislation.gov.uk data reuse documentation — legislation model:
  <https://legislation.github.io/data-documentation/model/legislation.html>
- Legislation.gov.uk data reuse documentation — effects:
  <https://legislation.github.io/data-documentation/model/effects.html>
- Legislation.gov.uk data reuse documentation — what data we hold:
  <https://legislation.github.io/data-documentation/what-we-have.html>
- Legislation.gov.uk — Changes to Legislation:
  <https://www.legislation.gov.uk/changes>
- Legislation.gov.uk — Explore our collections:
  <https://www.legislation.gov.uk/explore>
- Legislation.gov.uk — Help:
  <https://www.legislation.gov.uk/help>
- LegalRuleML Core Specification Version 1.0 (OASIS Standard, 30 August 2021):
  <https://docs.oasis-open.org/legalruleml/legalruleml-core-spec/v1.0/os/legalruleml-core-spec-v1.0-os.html>
- FRBRoo: Definition of Object-Oriented FRBR, version 2.4 (IFLA, 2015/2016):
  <https://www.ifla.org/wp-content/uploads/2019/05/assets/cataloguing/FRBRoo/frbroo_v_2.4.pdf>
- TEI P5 Guidelines — The TEI Header:
  <https://www.tei-c.org/release/doc/tei-p5-doc/en/html/HD.html>
- TEI P5 Guidelines — Default Text Structure:
  <https://www.tei-c.org/release/doc/tei-p5-doc/en/html/DS.html>
- TEI P5 Guidelines — Language Corpora:
  <https://www.tei-c.org/release/doc/tei-p5-doc/en/html/CC.html>

Legal and government sources:

- Brazil, Lei Complementar nº 95, de 26 de fevereiro de 1998 (compiled text, Planalto):
  <https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp95.htm>
- Brazil, Decreto-Lei nº 5.452, de 1º de maio de 1943 (CLT, compiled text, Planalto):
  <https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm>
- Brazil, Lei nº 10.406, de 10 de janeiro de 2002 (Código Civil, compiled text, Planalto):
  <https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm>
- United States, 1 U.S.C. § 204 (Office of the Law Revision Counsel):
  <https://uscode.house.gov/us/usc/t1/s204/>
- United States, Office of the Law Revision Counsel — Positive Law Codification:
  <https://uscode.house.gov/codification/legislation.html>
- United States, Office of the Law Revision Counsel — About Classification of Laws to the United States Code:
  <https://uscode.house.gov/about_classification.html>
- United States, Office of the Law Revision Counsel — United States Code Classification Tables:
  <https://uscode.house.gov/classification/tables.html>
- European Union, EUR-Lex — Codification:
  <https://eur-lex.europa.eu/EN/legal-content/glossary/codification.html>
- European Union, EUR-Lex — Consolidation:
  <https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=LEGISSUM%3Aconsolidation>
- European Union, EUR-Lex — Consolidated texts:
  <https://eur-lex.europa.eu/collection/eu-law/consleg.html>
- France, Secrétariat général du Gouvernement — Guide de légistique (4e édition, 2026):
  <https://www.legifrance.gouv.fr/contenu/Media/files/autour-de-la-loi/guide-de-legistique/guide_legistique_2026.pdf>
- France, Guide de légistique — fiche 1.4.1, Sources documentaires : Légifrance (2024):
  <https://www.legifrance.gouv.fr/contenu/Media/files/autour-de-la-loi/guide-de-legistique/2024_09_04_fiche_1.4.1_sources_documentaires_0.pdf>
- France, Guide de légistique — fiche 1.4.2, Codification (2024):
  <https://www.legifrance.gouv.fr/contenu/Media/files/autour-de-la-loi/guide-de-legistique/2024_09_04_fiche_1.4.2_codification.pdf>
- France, Légifrance — Informations de mises à jour (consolidation):
  <https://www.legifrance.gouv.fr/contenu/en-tete/informations-de-mises-a-jour>
- United Kingdom, Law Commission — Form and Accessibility of the Law Applicable in Wales (Law Com No 366, 2016):
  <https://assets.publishing.service.gov.uk/media/5a80a17340f0b62305b8c414/57148_Law_Comm_366_V1_Eng_Web.pdf>

Corpus linguistics and legal-corpus research:

- EAGLES — Preliminary Recommendations on Corpus Typology (1996):
  <https://www.ilc.cnr.it/EAGLES96/corpustyp/corpustyp.html>
- EAGLES — What is a corpus?:
  <https://www.ilc.cnr.it/EAGLES96/corpintr/node13.html>
- Douglas Biber, "Representativeness in Corpus Design", Literary and Linguistic
  Computing 8(4) (1993): 243–257, <https://doi.org/10.1093/llc/8.4.243>
- Neal Goldfarb, "The Use of Corpus Linguistics in Legal Interpretation", Annual
  Review of Linguistics 7 (2021): 473–491,
  <https://doi.org/10.1146/annurev-linguistics-050520-093942>
- Stephen C. Mouritsen, "Corpus Linguistics in Legal Interpretation: An Evolving
  Interpretative Framework", International Journal of Language & Law 6 (2017): 67–89,
  <https://doi.org/10.14762/jll.2017.067>
- Ilias Chalkidis, Manos Fergadiotis and Ion Androutsopoulos, "MultiEURLEX — A
  multi-lingual and multi-label legal document classification dataset for zero-shot
  cross-lingual transfer", EMNLP 2021,
  <https://doi.org/10.18653/v1/2021.emnlp-main.559>

Rules-as-code / law-as-code:

- James Mohun and Alex Roberts, "Cracking the code: Rulemaking for humans and machines",
  OECD Working Papers on Public Governance No. 42 (2020),
  <https://doi.org/10.1787/3afe6ba5-en>
- OpenFisca documentation — Architecture:
  <https://openfisca.org/doc/architecture.html>
- OpenFisca documentation — Parameters:
  <https://openfisca.org/doc/key-concepts/parameters.html>
- OpenFisca documentation — What OpenFisca will not do for you:
  <https://openfisca.org/doc/index.html>
- Denis Merigoux, Nicolas Chataing and Jonathan Protzenko, "Catala: a programming
  language for the law", Proceedings of the ACM on Programming Languages 5(ICFP)
  (2021), <https://doi.org/10.1145/3473582>
