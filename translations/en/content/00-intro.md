<!-- source-sha256: 77b0a67ba6f8236dfee9c2774c39f656aea5421fda6381d57a260d841d2e152f -->
# How to Use This Book and Master Map

*The Mathematics of Reading Programs* connects the foundations of programming languages, compilers, and formal verification across four tightly aligned layers — **abstract syntax, judgment rules, paper proofs, and machine-checked Lean 4 code** — organized into **3 Parts and 9 Modules** (43 core chapters, 43 workbooks with 344 extra problems, and 129+ Lean 4 proofs).

## Four Perspectives on Semantics and Proof Tools

When reading programs mathematically, we pair what is observed with an appropriate inductive or coinductive structure across four complementary frameworks.

| Axis | Operational Semantics | Denotational Semantics | Axiomatic &amp; Abstract Verification | Type Theory &amp; Logical Relations |
| --- | --- | --- | --- | --- |
| **Central question** | **How does a program step** ($t \to u$) or evaluate ($t \Downarrow v$)? | **Which mathematical morphism** in an order or category does a program denote? | **Which invariants or abstract summaries** hold prior to execution? | Which stuck states do types rule out, and **when are two implementations indistinguishable**? |
| **Core judgment / notation** | $t \to u$, $t \Downarrow v$, $\langle c,\rho,\kappa\rangle \mapsto \dots$ | $\llbracket e \rrbracket \in D$, $\mathrm{lfp}(F) = \bigsqcup_n F^n(\bot)$ | $\{P\}\ c\ \{Q\}$, $P \ast R$, $\alpha(C) \sqsubseteq A$ | $\Gamma \vdash t : A$, $\Pi(x:A).B(x)$, $(t_1, t_2) \in \mathcal{R}_A(k, w)$ |
| **Nontermination &amp; effects** | Infinite paths, stuck terms, coinductive Interaction Trees (`ITree`) | Bottom $\bot$, partial maps, monad transformers $T(A)$ | Partial correctness vs decreasing variant $V$ for total correctness | Unary logical predicates (SN), linear context split, Kripke × step-index |
| **Signature proof methods** | Derivation induction, evaluation contexts, forward simulation (`rank` drop) | Monotonicity, Scott continuity, Kleene fixpoints, computational adequacy | Weakest preconditions (`wp`), disjoint heap frame rule, Galois soundness | Substitution lemma, progress &amp; preservation, fundamental theorem, NbE |
| **Modules in this book** | M1(`w07`), M2(`m2-1`–`m2-4`), M4(`m4-5`), TB(`tb-3`, `tb-4`, `tb-6`) | M6(`m6-1`–`m6-3`), TB(`tb-2`) | M7(`m7-1`–`m7-3`), TB(`tb-5`) | M1(`w03`–`w06`), M3(`m3-1`–`m3-6`), M4(`m4-1`–`m4-4`), M5(`m5-1`–`m5-6`), M8, TB(`tb-1`) |

## Four Progressive Learner Reading Paths

Choose one of four self-contained tracks matched to your background and goal. If you are new to the book, start with the 60-minute [First Lesson · Applying a Function Twice](../study/first-lesson.md) and the [16-Question Readiness Quiz](../study/diagnostic.md).

| Reading Path | Audience &amp; Goal | Chapters Included | Companion Tools |
| --- | --- | --- | --- |
| **① 8-Week Proof Bootcamp** | Engineers building rapid fluency in judgments, natural deduction, induction, first-order models, and decidability in Lean 4 | All of Part I: `w01`–`w08` (8 chapters · 8 weeks) | [First Lesson](../study/first-lesson.md) · [Readiness Quiz](../study/diagnostic.md) · [`Twice.lean`](../lean/PLDeep/Labs/Twice.html) |
| **② Core PL Engineer (24 Ch.)** | PL and compiler developers mastering λ-calculus, STLC safety, System F, HM inference, bidirectional checking, logical relations, CEK, dependent Π/Σ, NbE, and kernels | `w01`–`w04` → `m2-1`–`m2-3` → `m3-1`–`m3-6` → `m4-1`–`m4-3`, `m4-5` → `m5-1`–`m5-2`, `m5-5`–`m5-6` → `m6-2`–`m6-3` → `m8-1` (24 ch.) | [PL Lecture Bridge](../study/bridge.md) · [`ScopeLab.lean`](../lean/PLDeep/Labs/ScopeLab.html) · [`OwnershipLab.lean`](../lean/PLDeep/Labs/OwnershipLab.html) |
| **③ Program &amp; Compiler Verification** | Verification engineers targeting Hoare VCG, Separation Logic, Abstract Interpretation, Forward Simulation, Translation Validation, and a Verified Compiler | `w01`–`w03`, `w05`–`w06` → `m2-1`–`m2-4` → `m3-1` → `m4-1`, `m4-4` → `m6-2` → `m7-1`–`m7-3` → `tb-3`–`tb-6` (20 ch.) | [`Index.lean`](../lean/PLDeep/Labs/Index.html) · [`FinalLab.lean`](../lean/PLDeep/Labs/FinalLab.html) · [Supplementary Labs](../study/labs.md) |
| **④ Complete 120-Week Mastery** | Full mastery of all 43 core chapters, 43 workbooks (344 problems), and 129+ Lean proofs across Parts I–III | Part I (`w01`–`w08`) + Part II (`m2-1`–`m8-2`) + Part III (`tb-1`–`tb-6`) (43 ch. · 78 core + 30 Track B + 12 review weeks) | [120-Week Study Plan](../study/schedule.md) · [6 Lean Labs](../study/labs.md) · All 43 Workbooks |

## 3-Part / 9-Module Dependency Map

Arrows mark conceptual and proof-technique dependencies. Within each module, read chapters in order and use the 3-line guide card (`In this chapter` · `Prerequisites` · `Next`) at the top of every chapter to orient yourself.

```text
[Part I · Foundations of Proof & Inductive Structure]
  M1 Mathematical Logic & Induction (w01–w08)
    │
    ▼
[Part II · Core Programming Language Theory]
  M2 λ-Calculus & Operational Semantics (m2-1–m2-4) ──► M7 Hoare, Separation Logic & Abstract Interp. (m7-1–m7-3)
    │                                                       │
    ▼                                                       │
  M3 Type Systems, Polymorphism & Inference (m3-1–m3-6)     │
    ├──► M4 Equivalence, Logical Relations & CEK (m4-1–m4-5)┤
    ├──► M5 Dependent Types, NbE & Kernels (m5-1–m5-6)      │
    ├──► M6 Categories, Domains & Monads (m6-1–m6-3) ───────┤
    └──► M8 Substructural Ownership & Concurrency (m8-1–m8-2)
                                                            ▼
[Part III · Advanced Research Track]
  TB Step-Indexed Logical Relations (tb-1) · Adequacy (tb-2) · Simulation (tb-3) · ITrees (tb-4) · TV (tb-5) · Verified Compiler (tb-6)
```

- **Part III connections**: [TB-1](tb-1.md) extends M4's logical relations with Kripke worlds and step-indexing; [TB-2](tb-2.md) connects M6's domain semantics to effectful computational adequacy. [TB-3](tb-3.md) develops forward simulation with anti-stuttering measures, [TB-4](tb-4.md) introduces coinductive Interaction Trees (`ITrees`), [TB-5](tb-5.md) contrasts verified compilation with translation validation, and [TB-6](tb-6.md) builds and proves an optimizing expression-to-stack compiler.

## Ten Hours a Week

| Time | Activity | How to use the chapter |
| --- | --- | --- |
| 4 hours | Read the chapter and primary sources | Survey the **Key Terms &amp; Notation** card, study the **Principles** annotated formulas, concept comparison tables, worked derivations, and counterexamples, then compare with the cited primary sources. |
| 3 hours | Write paper proofs and exercises | Check the **Proof strategy** induction target and generalization, then reconstruct the **Board proof exercise**, chapter **Exercises**, and **Workbook** problems on blank paper. |
| 2 hours | Formalize in Lean 4 | Follow the top `Lean 4` metadata bar and collapsible `Lean 4 formalization` cards into the static viewer, then write and check your own proofs under `lean/PLDeep/Solutions/`. |
| 1 hour | Paper synthesis and study log | Note which assumption or theorem a cited paper extends, and record your self-check progress and notes in the chapter's **Self-Check &amp; Study Progress** drawer. |

## Eight Steps to Read Each Chapter

1. Read the top **3-line chapter guide** (`In this chapter` · `Prerequisites` · `Next`) and the 4-column **Key Terms &amp; Notation** summary card.
2. Trace the concrete anchor example and **Annotated Formula** callout in **Principles**, stating the inputs, premises, and conclusion of each judgment aloud.
3. Use the **Concept Comparison Table** and **SVG diagram** to lock down boundaries between neighboring notions (e.g., image vs preimage, progress vs preservation, ordinary `∧` vs separating `∗`).
4. Reproduce **Small Hand Calculations and Derivations** on blank paper with the text covered.
5. In **Counterexamples and Assumptions**, drop one premise at a time and locate the exact proof line that breaks.
6. Read the **Proof strategy** and **Lean Verification** section, checking induction targets, `generalizing` clauses, and linked declarations in the [Lean 4 source viewer](../lean/index.html).
7. Work through the **Board proof exercise** and **Exercises** before expanding the solutions and opening the companion workbook.
8. Review bilingual terms, primary references, and your checklist in the **Glossary**, **Sources and Further Reading**, and **Self-Check &amp; Study Progress** drawers.

The [sample chapter](_sample.md) previews derivation trees, Lean 4 citations, and collapsible explanations.

## Four Self-Checks at the End of Each Module

- Can you state the core definitions and judgment rules precisely without dropping quantifiers?
- Can you explain the induction target and generalization of the representative theorem and reconstruct its key case at the board?
- Can you formalize a small worked example and counterexample in Lean 4?
- Can you explain what a cited book or research paper extends beyond the chapter's baseline model?

If any answer feels uncertain, revisit the relevant comparison table and counterexample section before advancing to the next module.

## Installing and Building Lean 4

Install Elan following the [official Lean installation guide](https://lean-lang.org/install/). The file `lean/lean-toolchain` pins [Lean 4.36.0](https://github.com/leanprover/lean4/releases/tag/v4.36.0), which Elan downloads automatically on first run:

```sh
(cd lean && lean --version && lake build)
bash scripts/check-lean.sh
```

Open `lean/` as the workspace root in your editor. To browse or run proofs in your browser without local installation, open the [Lean 4 source viewer](../lean/index.html) or launch any module in `Lean 4 Web` or GitHub Codespaces. The audit script `scripts/check-lean.sh` verifies at the kernel level that no theorem uses `sorry` or unexpected axioms.
