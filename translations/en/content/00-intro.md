# How to Use This Book

This book is for readers who have taken a graduate programming languages course and have used compilers and Lean. It revisits mathematical logic, the λ-calculus, System F, program equivalence, and dependent types through definitions and proofs. The core takes 78 weeks, and the track on semantics and compiler verification takes another 30.

## Ten Hours a Week

| Time | Activity | How to use the chapter |
| --- | --- | --- |
| 4 hours | Read the book and primary sources | Read the definitions and rules, then trace worked examples and counterexamples. Look for the same definitions and premises in the cited sources. |
| 3 hours | Write proofs and solve exercises | Reproduce a derivation by hand and write your own proofs. Mark where each premise is used. |
| 2 hours | Work in Lean | Build the chapter modules and formalize a small example or a proof you wrote by hand. |
| 1 hour | Read a paper and review the week | Identify which definition or result the paper extends, then record an exercise to revisit. |

## How to Read a Chapter

1. Check prerequisites and learning goals.
2. Identify the inputs and conclusions of each judgment and explain the rules aloud.
3. Reproduce the examples with the text covered.
4. Drop an assumption and locate the first step that fails.
5. Find and build the cited Lean definitions and theorems.
6. Solve the exercises before opening the explanations.
7. Use the glossary to connect Korean terms with their English counterparts.
8. Follow the references to the original definitions and proofs.

The [sample chapter](_sample.md) shows derivation trees, Lean references, and collapsible explanations.

## At the End of Each Module

- Can you define the central concepts precisely?
- Can you reconstruct the proof of a representative theorem?
- Can you formalize a small example in Lean?
- Can you explain what a related paper extends?

If any answer is unclear, revisit the corresponding chapter before continuing.

## Prerequisites by Module

```text
M1 Mathematical logic → M2 λ-calculus and operational semantics → M3 Type systems
M3 → M4 Program equivalence, M5 Dependent types, M6 Denotational semantics
M2 → M7 Program verification
M3 → M8 Types and concurrency
M4, M6, M7, M8 → Track B: Semantics and compiler verification
```

TB-1 continues the logical relations of M4. TB-2 builds on the denotational semantics in M6. TB-3 introduces simulation, TB-4 covers interaction semantics, and TB-5 compares verification methods. In TB-6 you will write an expression compiler for a stack machine and prove its correctness.

## Installing and Building Lean

Install Elan through the [official Lean installation guide](https://lean-lang.org/install/). The file `lean/lean-toolchain` pins [Lean 4.36.0](https://github.com/leanprover/lean4/releases/tag/v4.36.0). From the repository root, run:

```sh
(cd lean && lean --version && lake build)
scripts/check-lean.sh
```

Open `lean/` as the project folder in your editor. To work on an exercise, place a file that imports the relevant chapter module under `lean/PLDeep/Solutions/`. The check script lists the axioms on which the chapter theorems depend.
