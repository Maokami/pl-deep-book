<!-- source-sha256: e943fb1e99df07de2df591ed236a5bd4b374cb56231923345773994fe3caf122 -->
<a id="검증된-컴파일과-번역-검증"></a>

# Verified Compilation and Translation Validation

<!-- vnext-upgrade:top-start -->

:::chapter-guide
*In this chapter.* Part III · TB Advanced Research Track (Chapter 5/6). Contrast pass-by-pass verified compilation (CompCert) with per-run translation validation (Alive2), and prove validator soundness (`checked`) via constant-folding normalization (`normalize`) and symbolic stack execution (`symbolic`) across all environments.

*Prerequisites.* The expression and stack-instruction model from [TB-3 Compositional Semantics and Simulation](tb-3.md) together with soundness vs. completeness reasoning from [M7-1 Hoare Logic and Verification Condition Generation](m7-1.md).

*Next.* [TB-6 Research Project: A Small Verified Compiler](tb-6.md) unifies `run`, `normalize`, and `validate` from this chapter with continuation-generalized compiler correctness and small-step equivalence.
:::

**Lean 4** · [`PLDeep.TB5`](../lean/PLDeep/TB5.html) ([`.lean`](../lean/PLDeep/TB5.lean) · 11 declarations · zero `sorry`) · [Solutions](../lean/PLDeep/Solutions/TB5.html) · [Workbook](../workbook/tb-5.md)

:::key-terms
| Term | Symbol | Core Meaning | Lean 4 Formalization |
| --- | --- | --- | --- |
| Translation validation | $\mathsf{validate}(e, c) = \mathsf{true} \Rightarrow \forall \rho,\; \mathsf{run}_\rho(c,[]) = [\mathsf{eval}_\rho(e)]$ | Keeps the optimizer untrusted and derives semantic preservation solely from checker acceptance | `validate`, `checked` |
| Semantic refinement | $\forall i,\; P(i) \Rightarrow B(c, i) \subseteq B(e, i)$ | Requires target behaviors to remain inside source-allowed behaviors wherever the source is defined | Alive2 UB / `poison` refinement direction |
| Constant-folding normalization | $\mathsf{eval}_\rho(\mathsf{normalize}(e)) = \mathsf{eval}_\rho(e)$ | Reduces literal differences $\mathsf{lit}(a)-\mathsf{lit}(b)$ at compile time to $\mathsf{lit}(a-b)$ | `foldSub`, `foldSound`, `normalizeSound` |
| Symbolic stack execution | $\mathsf{run}_\rho(c, \mathsf{map}\,\mathsf{eval}_\rho\,s) = \mathsf{map}^?(\mathsf{map}\,\mathsf{eval}_\rho)(\mathsf{symbolic}(c,s))$ | Executes instructions over expression stacks so one run covers every concrete environment $\rho$ | `symbolic`, `symbolicSound` |
:::

<!-- vnext-upgrade:top-end -->

<a id="이-장에서-할-일"></a>

## What You Will Do in This Chapter

One approach proves a theorem about every transformation performed by an optimization pass. Another checks each output the pass generates against its source. We compare CompCert’s pass-by-pass semantic preservation with Alive2’s translation validation, then write a small validator for the [expressions and stack machine of TB-3](tb-3.md). Of the ten hours, spend two on the correctness specification and trust boundary, two calculating validator results, two on semantic refinement and validation limits, three on Lean and exercises, and one reviewing the meanings of acceptance and rejection.

<a id="원리"></a>

## Principles

<!-- vnext-upgrade:principles-top-start -->

**Worked warm-up example.** For source $e = 8 - 3$, `normalize e` is $\mathsf{lit}(5)$. The folded candidate `[push 5]` produces symbolic stack `[lit 5]` and is accepted (`acceptsFolded`), whereas the reversed-operand bug `[push 3, push 8, sub]` folds $3 - 8 = 0$ on symbolic stack `[8, 3]` to `[lit 0]` and is rejected (`rejectsReversed`). Meanwhile, candidate `load x; push 2; sub` for $(x - 1) - 1$ computes equal values in every natural-number environment yet is conservatively rejected because $(x-1)-1 \neq x-2$ structurally—soundness without completeness.

:::annotated-formula Symbolic-Concrete Commutation and Validator Soundness (`symbolicSound`, `checked`)
$$
\frac{\overbrace{\mathsf{symbolic}(c, []) = \mathsf{some}\,[\mathsf{normalize}(e)]}^{\mathsf{validate}(e,c) = \mathsf{true}} \quad \overbrace{\mathsf{run}_\rho(c, \mathsf{val}_\rho(s)) = \mathsf{map}^?\,\mathsf{val}_\rho\,(\mathsf{symbolic}(c,s))}^{\text{Symbolic-concrete commutation (\texttt{symbolicSound})}}}{\forall \rho,\; \mathsf{run}_\rho(c, []) = \mathsf{some}\,[\mathsf{eval}_\rho(e)]}
$$
1. **Generalizing the symbolic stack (`symbolicSound`)**: Because each instruction mutates the stack, induct via `induction cs generalizing s` to commute concrete execution `run ρ` with concretization $\mathsf{val}_\rho = \mathsf{List.map}(\mathsf{eval}_\rho)$.
2. **Matching stack underflow (`sub` arity split)**: Mapping `eval ρ` preserves list length, so stacks of length $0$ or $1$ yield `none` on both sides, while $r :: l :: s'$ aligns top values via `foldSound`.
3. **From Boolean check to $\forall \rho$ theorem (`checked`)**: Convert `validate e cs = true` via `of_decide_eq_true`, instantiate `symbolicSound` at $s = []$, and rewrite with `normalizeSound` to conclude `run ρ cs [] = some [eval ρ e]`.
:::

:::diagram tb-5-verified-vs-tv
Trust-boundary contrast between a verified compiler (CompCert, proving one $\forall p$ theorem over the compiler function) and translation validation (Alive2, running a proved-sound symbolic checker `validate e cs = true` on each untrusted `(source, candidate)` pair).
:::

<!-- vnext-upgrade:principles-top-end -->

A verified compiler theorem quantifies over compilation and interprets the result in the target language semantics. For example, if $\mathsf{compile}(p)=\mathrm{ok}(q)$ and the source program is well-defined, the theorem might say that the observable behavior of $q$ is allowed by the source semantics. A theorem often assumes successful compilation because a compiler can legitimately report an error on unsupported input. The theorem applies to code that the compiler marks as successfully compiled. For a semantics permitting undefined behavior, check the premises and direction of behavioral inclusion. Target failures must not be introduced on inputs where the source is defined. For nondeterministic execution, constraining all target behaviors is distinct from implementing every source behavior.

Each of CompCert’s languages specifies states, transitions, and observations. Each pass has a transformation between adjacent languages and a semantic preservation theorem. For example, even when the representation of stack frames and registers changes between intermediate languages, the simulation relation can maintain a property relating variable values to memory states. Later passes can implement similar states differently, and path theorems can still be composed if their starting and finishing conditions agree. Composing pass results requires the first pass’s output to satisfy the next pass theorem’s premises. If the second pass requires a safe intermediate program, use the first pass’s conclusion or a separate invariant to establish that safety. If the first pass gives $B(q)\subseteq B(p)$ and the second $B(r)\subseteq B(q)$ for the same observations, compose the inclusions to obtain $B(r)\subseteq B(p)$. The trust boundary includes the proof assistant kernel, formal source and target semantics, and assumptions about how the verified systems connect to actual execution tools. To see how far the theorem applies to the resulting executable, examine where parsing, preprocessing, external functions, assembly, and linking are handled.

In translation validation, an untrusted producer generates candidate $q$ for $p$. Validator $V$ permits adopting the candidate only if $V(p,q)=\mathsf{true}$. Validator soundness ensures preservation for an accepted candidate. The producer’s choice of algorithm is immaterial to that theorem. Completeness would require accepting every correct candidate, but a practical validator can reject a safe candidate because it times out or cannot find a proof. A separate adoption policy can then select another candidate, fall back to a slower verified path, or report compilation failure. A theorem covering all accepted candidates is stronger than executing a few tests that happen to agree.

<a id="alive2의-정제-질문"></a>

### Alive2’s Refinement Question

Alive2 performs bounded translation validation between pre- and post-optimization LLVM IR. It poses an SMT query asking whether the two semantics admit a counterexample within the chosen bounds. Given the result sets permitted by source and target, the query asks whether the target fails on an input where the source is defined or introduces a result that the source disallows. LLVM’s undefined behavior and rules for values such as `poison` and `undef` affect the allowed behaviors on either side. Its model therefore goes beyond comparing arithmetic expressions with ordinary integer equalities. Finite-depth loop unrolling can establish a result within that depth. Extending it to all longer runs requires checking the bounds and assumptions.

Alive2’s SMT-based technique and this chapter’s symbolic validator both decide whether to adopt a candidate. Our example uses branch-free natural-number arithmetic, so no path or loop bounds are needed. Instead of proving equalities between semantically equal expressions in general, it accepts only structurally identical results in a small normal form. The arithmetic is truncated natural-number subtraction, without LLVM’s fixed-width bit vectors or nondeterministic value rules. The model separately accounts for stack-machine failure from missing operands. The Lean theorem guarantees equality for all environments of the agreed natural-number model.

<a id="검증-결과와-프로그램-행동의-방향"></a>

### Validation Results and the Direction of Behavior Inclusion

For behavior set $B(e,i)$, one comparison for source $e$ and target $c$ requires $B(c,i)\subseteq B(e,i)$ at every input $i$. If the source nondeterministically returns 0 or 1 and the target returns only 1, inclusion holds. Adding 2 to the target breaks it because 2 is outside the source set. An observation requiring equality in both directions would reject even the first example. When reading a refinement result, determine whether the implementation is allowed fewer choices and how failure and divergence enter the behavior set.

If guarantees are required only for inputs meeting the source specification’s premise, use $P(i)\Rightarrow B(c,i)\subseteq B(e,i)$. To turn this into a search for counterexamples, seek both $P(i)$ and an observation present in the target but absent in the source. A witness meeting both conditions can be checked against the two formal semantics at that input. If no model is found after exploring only some executions, the absence applies to the constraints actually explored. This chapter’s validator theorem quantifies over every interpretation of variables in a common environment. Since executable code is a finite list, there is no loop-depth bound.

Validator soundness also has implications for adoption. If the producer submits candidate $c$ and validation accepts it, execution must receive that candidate itself under the same environment and observation boundary. An unchecked pass modifying the accepted output makes the earlier approval insufficient for the modified code. Use the accepted candidate unchanged, or prove that the later translation preserves semantics and compose the two theorems. In the example, check at the end that `checked` gives a concrete execution equality for the very code supplied to the function.

<a id="기호-스택과-검증기-명세"></a>

### The Symbolic Stack and the Validator Specification

Keep source expressions representing the stack values, without assigning concrete values to environment $\rho$. `push n` pushes a literal expression and `load x` pushes a variable expression. `sub` pops right expression $r$ and left expression $l$, then pushes $l-r$. When both inputs are literals, push a single literal computed immediately. Call this operation $\mathsf{foldSub}$. Its denotation is $\mathsf{eval}_\rho(l)-\mathsf{eval}_\rho(r)$, by inspecting both input forms. For two literals it computes the actual natural-number subtraction. Otherwise evaluation of the preserved syntax follows the definition for a difference. Define $\mathsf{normalize}$ on source expressions using the same rule recursively from the subexpressions upward. Induction on the expression uses each subexpression’s normalization equality and then the equality for $\mathsf{foldSub}$.

Relate symbolic execution $\mathsf{symbolic}$ to concrete execution $\mathsf{run}_\rho$ as follows. With empty code, evaluating each symbolic stack entry gives the concrete stack. With a first instruction and a tail, concretizing the stack after the first symbolic step gives the same result as executing the concrete instruction. Apply the induction hypothesis for the tail at that stack. For `push` and `load` use the definition of expression evaluation. If `sub` has zero or one stack entry, both executions fail. With at least two, the denotation equality for symbolic subtraction equates the new top values, and induction applies to the remaining instructions. Proving the specification for arbitrary initial stacks handles changing stack lengths naturally in the induction.

Validator $V(e,c)$ computes whether running code $c$ from an empty symbolic stack returns exactly $[\mathsf{normalize}(e)]$. The check distinguishes failure, a successful empty stack, and stacks with more than one value. If the equality holds, concretize the symbolic result in arbitrary $\rho$ to obtain $[\mathsf{eval}_\rho(\mathsf{normalize}(e))]$, then use normalization soundness to recover the original source value $\mathsf{eval}_\rho(e)$. A correct candidate can be rejected when its normal form differs. For every accepted candidate the theorem holds across all environments.

<!-- vnext-upgrade:principles-bottom-start -->

| Axis | Verified Compiler (CompCert Pass Proof) | Translation Validator (Alive2 / `validate`) |
| --- | --- | --- |
| What is proved & when | Proves $\forall p$ once offline for the compiler pass function `compile` itself | Proves checker soundness `checked` once; checks each `(e, cs)` pair at compile time |
| Trusted computing base | Excludes compiler passes from TCB, but every pass change requires updating its proof | Leaves complex heuristic optimizers untrusted; only the small validator sits in the TCB |
| Completeness & rejections | Produces verified code for every supported input program without false rejections | Sound but incomplete: safe optimizations (`x - 0 ↦ x`) outside the normalizer/SMT bound are rejected |
| Compile-time overhead | Zero per-compilation checking overhead once the compiler is verified | Pays symbolic execution or SMT query cost per run and needs a verified fallback on rejection |

<!-- vnext-upgrade:principles-bottom-end -->

<a id="작은-손계산과-유도"></a>

## Small Hand Calculations and Derivations

The normal form of $e=8-3$ is literal 5. Candidate $[\mathsf{push}(5)]$ turns the empty symbolic stack into $[\mathsf{lit}(5)]$, so validation returns true. For ordinary compiled code $[\mathsf{push}(8),\mathsf{push}(3),\mathsf{sub}]$, the symbolic stack goes through $[8]$, $[3,8]$, and $[5]$, yielding the same result. Changing the order to $[\mathsf{push}(3),\mathsf{push}(8),\mathsf{sub}]$ gives symbolic stack $[8,3]$, so subtraction removes right operand 8 from left operand 3. Truncation at zero yields 0, different from source normal form 5, so validation fails.

For a variable example, take $e=(x-2)-1$. The original code’s symbolic execution gives $[x]$, $[2,x]$, $[x-2]$, $[1,x-2]$, and $[(x-2)-1]$. Its result is structurally identical to the normalized source, so the validator accepts it. If the candidate is code for $x-3$, natural-number subtraction gives equal values for both expressions, but this validator folds only when two literal operands meet directly. The two results remain $(x-2)-1$ and $x-3$ and validation fails. This distinguishes finding a concrete execution with different results from lacking rules to establish an equality.

<a id="기호-실행의-귀납을-스택에서-확인하기"></a>

### Checking the Symbolic Execution Induction on the Stack

Let $\mathsf{val}_\rho(s)$ be the list obtained by applying $\mathsf{eval}_\rho$ to every expression in symbolic stack $s$. $\mathsf{symbolic}(c,s)$ returns either failure or a symbolic list. Preserve failure and turn a successful list into $\mathsf{val}_\rho$. The key equality says this gives $\mathsf{run}_\rho(c,\mathsf{val}_\rho(s))$. Keep the stack arbitrary in the induction statement, and inspect code $c$ one instruction at a time.

1. When the code is empty, the symbolic side succeeds with $s$ unchanged. Evaluating the list gives $\mathsf{val}_\rho(s)$. The concrete side also succeeds with its original stack.
2. If the first instruction pushes a literal, the new symbolic stack is $\mathsf{lit}(n)::s$. Evaluating it gives $n::\mathsf{val}_\rho(s)$, the concrete stack just after the instruction. Apply the induction hypothesis for the remaining code to this new symbolic stack. Variable lookup follows the same argument because $\mathsf{var}(x)$ evaluates to exactly $\rho(x)$.
3. If the first instruction is subtraction, split on symbolic stack length 0, 1, or at least 2. Evaluating each list entry preserves length, so both symbolic and concrete runs fail in the two short cases. With two entries, at $r::l::s'$ the new symbolic top is $\mathsf{foldSub}(l,r)$. Use its concretization equality $\mathsf{eval}_\rho(l)-\mathsf{eval}_\rho(r)$ to match the new top of the concrete stack. The underlying stack $s'$ remains in the same order on both sides. Apply the induction hypothesis to the new symbolic stack and remaining code.

Finally convert the assumption that Boolean validation returns true into a structural equality. The empty symbolic stack concretizes to an empty stack, and the accepted successful list on the right contains just one normalized expression. Substituting this result into the main equality gives a successful target execution with one concrete value, that of the normalized expression. Use normalization soundness to substitute the original source evaluation. Since no special assumption was made on $\rho$, accepted code satisfies the theorem in arbitrary environments.

<a id="반례와-가정"></a>

## Counterexamples and Assumptions

If the validator compares only the first value on the final stack, it could accept candidate `push 42; push 5` as equivalent to source literal 5. The head of final stack $[5,42]$ is 5, but the whole stack also contains 42. Later code might read the extra entry. The specification here requires an empty initial stack and exactly one result, so it checks the complete symbolic result, including its length. The compiler specification for arbitrary initial stacks is proved separately in [TB-6](tb-6.md).

A validator testing just one concrete input might incorrectly accept constant 5 and variable $x$ as equal at $\rho(x)=5$. The symbolic stack leaves the variable uninterpreted until evaluation and thus distinguishes the candidates throughout comparison. Execution on a target machine also requires that integer operations have the same meaning as in this module. For example, 3 minus 8 with fixed-width modular arithmetic yields a nonzero result. For such a target, reprove that the symbolic step agrees with the arithmetic of the actual instruction.

To extend validation to a compiler with output effects, a symbolic stack comparing returned values alone is insufficient. Add an output-event list to the symbolic state and record the value expressions in exact order. For example, original code emitting $[4,7]$ and a candidate emitting $[7,4]$ have different ordered traces even if both return 0. Specify soundness by comparing the concretized final stack and symbolic trace together, then include both observations in candidate validation.

<a id="한계를-늘렸을-때만-드러나는-차이"></a>

### Differences That Appear Only at Larger Bounds

Compare a finite program returning literal 0 with a program looping back to itself silently. A weak condition checking only the result of normally terminating target executions holds vacuously for the looping target. To require that source termination be preserved, include divergence among behaviors or require a separate progress or termination theorem. The small validator here executes by structural recursion on a list of instructions and requires exactly one successful value, so it cannot express such an infinite loop. Restating a loop-language theorem in the same terms as this example would miss the distinction.

A small example also illustrates finite unrolling bounds. Suppose the source returns 0 in the third iteration and the target returns 1 at the same point, with no observable events earlier. Comparing at most two iterations reveals no different return values. Increasing the bound to three exposes normal results $0$ and $1$, showing that the target result is disallowed by the source. When checking a tool’s bound, consider where external observations occur and how many transitions are enumerated before them.

<!-- vnext-upgrade:scope-start -->

| Dropped Premise | Where the Proof Breaks | Concrete Counterexample |
| --- | --- | --- |
| Compare **only the top stack element (`head?`)** instead of the full list | Loses stack-length discipline `[normalize e]`, permitting leftover junk below the top | Candidate `push 42; push 5` is falsely accepted for literal $5$, leaking $42$ onto the stack |
| Replace symbolic variables with **testing in one concrete environment $\rho_0$** | Accidental value collision at $\rho_0$ destroys universal quantification over $\forall \rho$ | Testing only at $\rho_0(x)=5$ falsely accepts `load x` as a valid compilation of constant $5$ |
| Mutate accepted code in an **unverified post-pass or mismatched arithmetic** | Breaks the semantic bridge between `checked`'s truncated `Nat` model and actual execution | $3 - 8$ validates as $0$ in `Nat`, whereas an 8-bit modular target produces $251$ at run time |

<!-- vnext-upgrade:scope-end -->

<a id="lean-검증"></a>

## Lean Verification

<!-- vnext-upgrade:lean-start -->

**Proof strategy.** Because `checked` assumes nothing about how candidate `cs` was produced, expression induction is unavailable; instead, induct over the **instruction list (`symbolicSound`)**. Stating the lemma only for empty stack `[]` fails after the very first `push` or `load`, so strengthen the invariant to an arbitrary symbolic stack `s : List Expr` via `induction cs generalizing s`. In the `sub` case, destruct `s` into `nil`, `cons r nil`, and `cons r (cons l s)`: the two underflow branches close by `rfl` (`none = none`), and the two-operand branch rewrites the new top via `foldSound` before invoking `ih (foldSub l r :: s)`.

**Verified declarations (`PLDeep.TB5`)** · [`run`](../lean/PLDeep/TB5.lean#run) · [`foldSub`](../lean/PLDeep/TB5.lean#foldSub) · [`foldSound`](../lean/PLDeep/TB5.lean#foldSound) · [`normalize`](../lean/PLDeep/TB5.lean#normalize) · [`normalizeSound`](../lean/PLDeep/TB5.lean#normalizeSound) · [`symbolic`](../lean/PLDeep/TB5.lean#symbolic) · [`symbolicSound`](../lean/PLDeep/TB5.lean#symbolicSound) · [`validate`](../lean/PLDeep/TB5.lean#validate) · [`checked`](../lean/PLDeep/TB5.lean#checked) · [`acceptsFolded`](../lean/PLDeep/TB5.lean#acceptsFolded) · [`rejectsReversed`](../lean/PLDeep/TB5.lean#rejectsReversed)

<!-- vnext-upgrade:lean-end -->

In the [chapter module](../lean/PLDeep/TB5.lean), `run` recurses on the shrinking instruction list. With no instructions, it succeeds with the current stack. If `sub` cannot access two values, the result is `none`. `symbolic` has the same instruction structure but stores expressions on the stack. In the following definition, `decide` computes exact result equality using derived decidable equality of expressions.

```lean
def validate (e : Expr) (cs : List Instr) : Bool :=
  decide (symbolic cs [] = some [normalize e])
```

`symbolicSound` says that for an arbitrary symbolic stack, evaluation before execution agrees with mapping evaluation over the returned stack after symbolic execution. In the `sub` case where two items can be popped, apply `foldSound` so that the two starting stacks for the remaining code coincide. The following theorem converts successful Boolean validation into an equality proof, then applies the equality and `normalizeSound` to the concretized result. The only requirement on the candidate is successful validation, regardless of how it was generated.

```lean
theorem checked {e : Expr} {cs : List Instr} (ok : validate e cs = true) (ρ : Env) :
    run ρ cs [] = some [eval ρ e] := by
  have h : symbolic cs [] = some [normalize e] := of_decide_eq_true ok
  have sound := symbolicSound ρ cs []
  simpa [h, normalizeSound] using sound
```

<a id="연습"></a>

## Exercises

<!-- vnext-upgrade:board-start -->

:::proof-exercise Board Proof Exercise · Deriving Validator Soundness from Symbolic-Concrete Commutation
Assuming (A) $\forall \rho\,e,\; \mathsf{eval}_\rho(\mathsf{normalize}(e)) = \mathsf{eval}_\rho(e)$ and (B) $\forall \rho\,c\,s,\; \mathsf{run}_\rho(c, s.\mathsf{map}(\mathsf{eval}_\rho)) = (\mathsf{symbolic}(c,s)).\mathsf{map}(\mathsf{List.map}(\mathsf{eval}_\rho))$, first prove the `sub` step of (B) on $s = r :: l :: s'$ using `foldSound`, and then deduce $\forall \rho,\; \mathsf{run}_\rho(c, []) = \mathsf{some}\,[\mathsf{eval}_\rho(e)]$ from $\mathsf{symbolic}(c, []) = \mathsf{some}\,[\mathsf{normalize}(e)]$.

<details><summary>Hint</summary>

Check the operand order of `run` on $\mathsf{eval}_\rho(r) :: \mathsf{eval}_\rho(l) :: s'.\mathsf{map}(\mathsf{eval}_\rho)$, rewrite $\mathsf{eval}_\rho(l) - \mathsf{eval}_\rho(r)$ with `foldSound`, and finally instantiate (B) at $s = []$.

</details>

<details><summary>Proof outline</summary>

1. On `sub :: cs` and $s = r :: l :: s'$, the left side unfolds to $\mathsf{run}_\rho(cs, (\mathsf{eval}_\rho(l) - \mathsf{eval}_\rho(r)) :: s'.\mathsf{map}(\mathsf{eval}_\rho))$.
2. Rewrite the head via `foldSound` to $\mathsf{eval}_\rho(\mathsf{foldSub}(l,r))$, turning the stack into $(\mathsf{foldSub}(l,r) :: s').\mathsf{map}(\mathsf{eval}_\rho)$ so the IH for `cs` closes the step (`symbolicSound`).
3. Instantiate (B) at $s = []$, substitute $\mathsf{symbolic}(c,[]) = \mathsf{some}\,[\mathsf{normalize}(e)]$, and apply (A) to obtain $\mathsf{run}_\rho(c,[]) = \mathsf{some}\,[\mathsf{eval}_\rho(e)]$ (`checked`).

</details>
:::

<!-- vnext-upgrade:board-end -->

1. Compute $\mathsf{validate}(8-3,[\mathsf{push}(5),\mathsf{push}(0)])$.

<details><summary>Solution</summary>

The symbolic stack is $[0,5]$ and the required result is $[5]$. Their structure differs, so validation rejects it.

</details>

2. What are the symbolic and concrete results when code executes `sub` immediately on an empty stack?

<details><summary>Solution</summary>

The two operands for the first instruction are missing in both cases. Both runs fail with `none`.

</details>

3. Can code for $x-0$ and $x$ always replace each other under this validator?

<details><summary>Solution</summary>

Their meanings agree in all natural-number environments, but $x-0$ is not a difference of two literals and is not folded. Ordinary compilation leaves a variable expression in one case and $x-0$ in the other, so the structural check rejects.

</details>

4. A translator executes the original code when a candidate is rejected. Which theorem must be checked separately?

<details><summary>Solution</summary>

The rejected candidate is discarded, which is consistent with the validator’s success soundness. A separate compiler correctness theorem must show that the original code returned implements the source semantics in the execution environment.

</details>

5. Confirm in Lean that replacing $8-3$ with code for constant 5 gives the right result in any environment.

<details><summary>Solution</summary>

`acceptsFolded` proves acceptance. Pass that proof to `checked` and reduce the source evaluation to obtain $[5]$. [Lean solution](../lean/PLDeep/Solutions/TB5.lean)

</details>

6. Suppose source $(x-1)-1$ and target $x-2$ compute over natural numbers. Explain whether the transformation is valid and what the validator reports.

<details><summary>Solution</summary>

If $x=0,1$, truncation gives 0 on both sides. If $x=n+2$, the left subtracts 1 again from $n+1$ to obtain $n$ and the right likewise yields $n$. These cases cover all natural numbers, so the transformation is valid. But symbolic execution does not fold a difference between a variable and a literal, and source normalization does not merge two nested differences. The symbolic expressions have different structures, so validation rejects the candidate.

</details>

[Additional workbook exercises for TB-5](../workbook/tb-5.md)

<a id="용어풀이"></a>

## Glossary

| Korean | English | Meaning |
| --- | --- | --- |
| 번역 검증 | translation validation | Check the semantic relationship of each source and result pair after a transformation. |
| 의미 보존 | semantic preservation | The observations of compiled code meet the requirements of the source semantics. |
| 의미 정제 | semantic refinement | Target behaviors stay within the behaviors permitted by the source. |
| 기호 스택 | symbolic stack | An operand stack storing expressions to concretize later. |
| 상수 접기 | constant folding | Replace an operation on constants with its compile-time result. |

<a id="출처와-더-읽기"></a>

## Sources and Further Reading

- Xavier Leroy, *Formal Verification of a Realistic Compiler*, *Communications of the ACM*, 2009. CompCert’s architecture and semantic preservation. [Author copy](https://xavierleroy.org/publi/compcert-CACM.pdf)
- Nuno P. Lopes et al., *Alive2: Bounded Translation Validation for LLVM*, PLDI, 2021. Refinement checking and finite loop unrolling. [PLDI paper](https://web.tecnico.ulisboa.pt/nuno.lopes/pubs/alive2-pldi21.pdf)

<a id="학습-점검"></a>

### Check Your Understanding

- [ ] State the semantic relationship guaranteed by successful translation validation, including its direction.
- [ ] Compute by hand what happens when the stack operands of subtraction are reversed.
- [ ] Explain the equality guaranteed by Lean’s `checked` when validation succeeds.
- [ ] Distinguish Alive2’s refinement relation from equality of results as used here.
