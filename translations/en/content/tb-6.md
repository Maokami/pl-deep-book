<!-- source-sha256: f5602a76000af240fc9ecf4874f1b64cc6f665476e8deb82c5f3bd3013d15866 -->
<a id="연구-프로젝트-작은-검증-컴파일러"></a>

# Research Project: A Small Verified Compiler

<!-- vnext-upgrade:top-start -->

:::chapter-guide
*In this chapter.* Part III · TB Advanced Research Track (Chapter 6/6 · Capstone Project). Unify the small-step stack machine of [TB-3](tb-3.md) with the functional runner and symbolic validator of [TB-5](tb-5.md): prove continuation and bottom-stack preservation (`compileSuffix`, `compilerCorrect`), automatic validator acceptance (`validatesCompiler`), optimizing compiler correctness (`optimizedCorrect`), and equivalence with deterministic small-step paths (`targetDeterministic`, `targetRunPath`).

*Prerequisites.* Directly imports `compile`, `Target`, and `Star` from [TB-3 Compositional Semantics and Simulation](tb-3.md) alongside `run`, `normalize`, `symbolic`, and `validate` from [TB-5 Verified Compilation and Translation Validation](tb-5.md).

*Next.* Completes the 43-chapter main text; open-ended extensions—new instructions, peak stack-depth bounds, and PC-indexed jumps—continue in the workbook and [`FinalLab.lean`](../lean/PLDeep/Labs/FinalLab.html).
:::

**Lean 4** · [`PLDeep.TB6`](../lean/PLDeep/TB6.html) ([`.lean`](../lean/PLDeep/TB6.lean) · 9 declarations · zero `sorry`) · [Solutions](../lean/PLDeep/Solutions/TB6.html) · [Workbook](../workbook/tb-6.md)

:::key-terms
| Term | Symbol | Core Meaning | Lean 4 Formalization |
| --- | --- | --- | --- |
| Continuation suffix invariant | $\mathsf{run}_\rho(\mathsf{compile}(e) \mathbin{++} k, s) = \mathsf{run}_\rho(k, \mathsf{eval}_\rho(e) :: s)$ | Appending arbitrary trailing code $k$ evaluates $e$ onto the stack and continues with $k$ | `compileSuffix`, `symbolicSuffix` |
| Bottom-stack preservation | $\forall s,\; \mathsf{run}_\rho(\mathsf{compile}(e), s) = \mathsf{some}(\mathsf{eval}_\rho(e) :: s)$ | Evaluates $e$ without clobbering or leaking entries below on any initial stack $s$ | `compilerCorrect` ($k = []$) |
| Optimizing pass composition | $\mathsf{compileFolded}(e) := \mathsf{compile}(\mathsf{normalize}(e))$ | Composes source normalization soundness with base compiler correctness modularly | `compileFolded`, `optimizedCorrect` |
| Relational-functional bridge | $a \to_{T,\rho}^* b \Rightarrow \mathsf{run}_\rho(a.1, a.2) = \mathsf{run}_\rho(b.1, b.2)$ | Shows deterministic small-step paths preserve the functional runner `run` at every step | `targetDeterministic`, `targetRunStep`, `targetRunPath` |
:::

<!-- vnext-upgrade:top-end -->

<a id="이-장에서-할-일"></a>

## What You Will Do in This Chapter

This project brings together the forward simulation and translation validator of the preceding chapters. Compile natural-number expressions to stack-machine instructions and prove that the compiled code pushes exactly one result while preserving every existing value of an arbitrary initial stack. Then compose the compiler with constant folding and check that functional execution and small-step execution agree. Track B’s project can be revisited over several weeks. For a ten-hour week, spend two hours on syntax and specification, two on code concatenation and hand calculation, two on quantification in the proofs, three on Lean and exercises, and one recording the verification scope of optimizations and extensions.

<a id="원리"></a>

## Principles

<!-- vnext-upgrade:principles-top-start -->

**Worked warm-up example.** Take $\rho(0)=10$, initial stack $s=[99,78]$, trailing continuation $k=[\mathsf{push}\,1, \mathsf{sub}]$, and $e = x_0 - (6 - 2)$. Unoptimized `compile e` reaches the boundary stack $[6, 99, 78]$ in $5$ steps before `k` finishes at $[5, 99, 78]$, whereas `compileFolded e` (`load 0; push 4; sub`) reaches the exact same boundary $[6, 99, 78]$ in $3$ steps. Throughout both runs, the caller's underlying stack $[99,78]$ survives untouched.

:::annotated-formula Continuation-Generalized Compiler Correctness and Optimization Composition (`compileSuffix`, `optimizedCorrect`)
$$
\underbrace{\mathsf{run}_\rho(\mathsf{compile}(e) \mathbin{++} \mathit{tail},\; s) = \mathsf{run}_\rho(\mathit{tail},\; \mathsf{eval}_\rho(e) :: s)}_{\text{\texttt{compileSuffix} (induction on $e$, $\forall \mathit{tail}, s$)}} \;\xrightarrow{\mathit{tail}=[],\; e \mapsto \mathsf{normalize}(e)}\; \underbrace{\mathsf{run}_\rho(\mathsf{compileFolded}(e),\; s) = \mathsf{some}(\mathsf{eval}_\rho(e) :: s)}_{\text{\texttt{optimizedCorrect} (\texttt{compilerCorrect} + \texttt{normalizeSound})}}
$$
1. **Chaining the two subexpression IHs (`sub l r`)**: Reassociating `(compile l ++ compile r ++ [sub]) ++ tail` into `compile l ++ (compile r ++ (sub :: tail))` lets `ihL` step to stack `eval ρ l :: s`, where `ihR` steps to `eval ρ r :: eval ρ l :: s` right in front of `sub :: tail`.
2. **Exact behavior even when `tail` fails**: Neither side assumes `tail` succeeds—if `tail` underflows, both sides return `none`; specializing `tail = []` reduces the right side to `some (eval ρ e :: s)` (`compilerCorrect`).
3. **Modular pass & validator reuse (`optimizedCorrect`, `validatesCompiler`)**: `optimizedCorrect` needs zero new induction—just `rw [compileFolded, compilerCorrect, normalizeSound]`—while `symbolicSuffix` mirrors `compileSuffix` on symbolic stacks to prove `validate e (compile e) = true`.
:::

:::diagram tb-6-stack-compiler
Continuation and bottom-stack preservation invariant (`compileSuffix`): running `compile (l - r) ++ tail` on initial stack `s` passes through `eval l :: s` and `eval r :: eval l :: s`, reduces `sub` to `(eval l - eval r) :: s`, and hands control cleanly to `tail`.
:::

<!-- vnext-upgrade:principles-top-end -->

<a id="문법-환경-명령"></a>

### Syntax, Environment, and Instructions

The source expressions $e$ of [TB-3](tb-3.md) include natural-number literal $n$, variable $x$, and difference $l-r$. Variable indices are natural numbers and environment $\rho$ maps every index to a value. Lookup cannot fail, so the evaluation function $\mathsf{eval}_\rho$ always returns a value. Subtraction on mathematical natural numbers is truncated at zero. A difference that would be negative gives 0. To obtain a richer integer model, change the source expressions and variable values and ensure that subtraction in the target instructions and constant folding uses the same arithmetic.

Stacks are lists with the top at the left. Target instruction `push n` pushes a literal and `load x` pushes $\rho(x)$ from the environment. `sub` changes $r::l::s$ to $(l-r)::s$. The leading $r$ is the right operand because the left operand was evaluated first. Empty code returns the stack. If `sub` has fewer than two operands, execution function $\mathsf{run}$ fails. Under the small-step semantics it has no subtraction transition with code still remaining, making it a stuck state. The success specification will show that the compiled segment cannot fail in this way.

The compiler translates a literal or variable to one corresponding instruction and $l-r$ to $\mathsf{compile}(l)\mathbin{++}\mathsf{compile}(r)\mathbin{++}[\mathsf{sub}]$. Record source evaluation order and target stack order in the contract and first check a difference of constants to catch reversed operands. When adding a new feature, define source evaluation and target execution, then state the correctness theorem first. An underspecified theorem can deprive the proof of the induction hypothesis it needs.

<a id="계속-코드와-스택의-일반화"></a>

### Generalizing Continuation Code and the Stack

The final requirement is that running the compiled expression for arbitrary environment $\rho$ and stack $s$ succeeds with output $\mathsf{eval}_\rho(e)::s$. Prove a stronger specification that admits continuation code. Executing with arbitrary trailing code $k$ gives the same result as pushing the expression value onto the stack and running $k$ alone.

$$
\mathsf{run}_\rho(\mathsf{compile}(e)\mathbin{++}k,s)=
\mathsf{run}_\rho(k,\mathsf{eval}_\rho(e)::s).
$$

The right-hand side need not succeed. If the continuation lacks operands, the whole execution on the left fails in the same way. Using an empty continuation proves successful execution of the compiled segment alone. The general equality relates execution of the continuation to execution of the whole code. For literals and variables, running one instruction reduces directly to the right-hand side. In difference case $l-r$, list associativity separates the left code from what follows. Give the induction hypothesis for $l$ the initial stack $s$ and continuation $\mathsf{compile}(r)\mathbin{++}[\mathsf{sub}]\mathbin{++}k$. Then the code for $r$ starts from $\mathsf{eval}_\rho(l)::s$. Giving that stack and $[\mathsf{sub}]\mathbin{++}k$ to the induction hypothesis for $r$ produces $\mathsf{eval}_\rho(r)$ and $\mathsf{eval}_\rho(l)$ in that order from the top. The last instruction reduces them to one value before running $k$, matching the definition of source $\mathsf{eval}_\rho(l-r)$ exactly. Choose $k=[]$ at the end to get correctness for the compiled segment alone.

The same conclusion can be obtained using a small-step path. For one target step $a\to b$, executing the instruction list and stack before the step should agree with executing the new list and stack after it. Unfold the execution function once for each constructor `push`, `load`, and `sub` to obtain the equality. Induction on path length extends it to $a\to^*b$. [TB-3](tb-3.md) gives a compiled-code termination path ending with empty code and the result on the stack. The path equality therefore yields the same successful functional result. Target determinism ensures the next state is unique given the first instruction and the shape of its operands. The determinism and path theorems explicitly connect the two execution definitions.

<a id="명령을-실행했을-때와-코드를-붙였을-때"></a>

### Executing Instructions and Appending Code

Compare functional and relational execution again. $\mathsf{Target}_\rho(a,b)$ derives one rule taking current configuration $a$ to next configuration $b$. If the first instruction is a push, the derivation supplies $a=(\mathsf{push}(n)::k,s)$ and $b=(k,n::s)$. Unfolding the function call on $a$ once thus gives the call on $b$. Lookup follows the same pattern with $\rho(x)$ in place of $n$. For subtraction the derivation already constrains the stack to shape $r::l::s$, so the success branch gives $(l-r)::s$ directly. These three equations establish `targetRunStep`.

Obtain the path equality by iterating the step equality. The calls for a zero-step path have identical inputs, so use reflexivity. With at least one step, the first transition equates execution at $a$ and $b$. By induction on the remaining path, execution at $b$ equals execution at final $z$. Compose the equalities at their common intermediate term to obtain the same result at $a$ and $z$. This also applies to finite prefixes that stop partway. An empty final code list is needed to read that result immediately as a final stack. The finite-path composition theorem and the compiler theorem identifying the shape of a reachable final state discharge distinct obligations.

The general continuation specification requires more than path equality alone. In combined code consisting of the compiled expression and trailing code, show that the expression’s steps do not consume any continuation instruction early. Every transition consumes one leading instruction, so appending $k$ to the code at both ends of a step preserves that transition by the same rule. Keep the empty path empty and transport one actual step at a time by induction. This preserves the continuation untouched throughout the path. If the code before it is exhausted at the final state, only $k$ remains. Apply functional execution equality along the path to obtain the result even when arbitrary $k$ fails. The base implementation proves this directly by induction on expressions. The path proof locates the same obligation in the transition system.

<a id="최적화와-검증기-연결"></a>

### Connecting Optimization and Validation

Constant folding uses $\mathsf{normalize}(e)$ from [TB-5](tb-5.md). It leaves literals and variables unchanged, normalizes both sides of a difference, and computes subtraction at compile time when both become literals. Otherwise it rebuilds the difference with normalized operands. The optimizing compiler applies the same expression compiler to the normalized expression. Instantiate the original compiler correctness theorem at $\mathsf{normalize}(e)$ to obtain $\mathsf{eval}_\rho(\mathsf{normalize}(e))$ at the top of the resulting stack. Normalization soundness rewrites it to $\mathsf{eval}_\rho(e)$. Two separate theorems thus connect a source-level optimization and machine code generation.

Symbolic execution also admits a continuation specification. It pushes a normalized expression onto the symbolic stack in place of the source’s evaluated value. After running both operands, executing `foldSub` at `sub` gives exactly the expression of the difference case of $\mathsf{normalize}$. Apply this equality to an empty symbolic stack and empty continuation to obtain the single normalized source expression and the original compiler’s acceptance equality `validate e (compile e) = true`. Proving validation of optimized code as well requires a separate idempotence theorem: normalizing an already normalized expression preserves its structure. Even without a general semantic equality decision procedure, the validator can be proved to accept the code produced by this compiler. To extend the argument to other optimizers, check whether their transformations use rules captured by the validator’s normal form.

<!-- vnext-upgrade:principles-bottom-start -->

| Axis | Relational Small-Step Spec (`TB3.compiledTrace`) | Functional Continuation Spec (`TB6.compileSuffix`) |
| --- | --- | --- |
| Execution model | Inductive relation `Target ρ : Config → Config → Prop` lifted via `Star` | Total recursive runner `run ρ : List Instr → Stack → Option Stack` |
| Determinism & stuck states | Stuckness is absence of outgoing steps; determinism proved via `targetDeterministic` | Determinism is built into functional evaluation; underflow returns `none` explicitly |
| Composing trailing code | Requires an extra code-frame lemma appending `tail` to every state along a path | Bakes `++ tail` directly into the IH so `rw [ihL, ihR]` composes subprograms in place |
| Bridge between models | `compiledTrace` supplies a reachable terminating small-step path | `targetRunPath` equates `run` across any `Star` path, uniting both specifications |

<!-- vnext-upgrade:principles-bottom-end -->

<a id="작은-손계산과-유도"></a>

## Small Hand Calculations and Derivations

Let $\rho(0)=10$, $e=\mathsf{var}(0)-(6-2)$, and initial stack $s=[99,78]$ be given. The source’s inner difference is 4 and the outer difference 6. The compiler emits `load 0; push 6; push 2; sub; sub`. Target execution gives stacks $[10,99,78]$, $[6,10,99,78]$, $[2,6,10,99,78]$, $[4,10,99,78]$, and $[6,99,78]$ in order. Appending continuation `push 1; sub` adds two last steps that pass through $[1,6,99,78]$ and yield $[5,99,78]$. The theorem’s right side obtains the same result by executing the two continuation instructions starting from $[6,99,78]$.

Optimization replaces the inner difference with literal 4. The outer left operand is a variable, so the outer difference remains. The code shrinks to `load 0; push 4; sub` and reaches $[6,99,78]$ after three steps from the same stack. Symbolically, `load 0` pushes expression $\mathsf{var}(0)$ in place of concrete 10. The final symbolic result $[\mathsf{var}(0)-4]$ matches the original expression’s normal form. Changing variable 0 in the environment leaves the symbolic equality intact, and established validator soundness supplies the concrete result for every environment.

Stack specifications can also be related to instruction count. Each literal and variable yields one instruction, and a difference adds the lengths of its operand code and one instruction for subtraction. To compute temporary stack usage, compare the left code’s peak depth, the right code’s peak while holding the left value, and the depth at subtraction when two values become one. Preserving the contents of the initial stack gives no upper bound on temporary depth on its own. For a project on performance or stack bounds, add a theorem connecting source size to concrete stack heights.

With relational execution alone, express the continuation theorem as follows. Suppose code $k$ has a path from stack $V(e)::s$ topped with the evaluated expression to final stack $t$. First obtain an execution path for the compiled expression and append $k$ to the remaining code at each state. The instruction rules still apply, making the new path valid. It now ends at $(k,V(e)::s)$. Concatenating with the given continuation path leads to final stack $t$. Here the premise gives a genuinely successful continuation path. The functional equality also covers the case where the continuation gets stuck, yielding the same failure on both sides. If nondeterminism prevents functional evaluation of the target, state the quantifier direction over paths and each admissible observation in the relational theorem.

<a id="프로젝트-확장의-기준-사례"></a>

### Baseline Cases for Extending the Project

When adding a stack instruction, define it in both execution models and check the changes using small cases. For example, push literal 0 and then discard the top value with a new instruction. Minimal inputs include empty code and a drop instruction with an empty stack. The former must succeed unchanged, while the latter fails for lack of an operand. On stack $[0,99]$, the drop makes $[99]$. The next instruction, if present, continues from that stack. These three cases check consistency among the transition constructor, the execution-function pattern, and the theorem that one step preserves the function result. If an optimization using the new instruction is subject to symbolic validation, check the same length condition and value preservation on the symbolic stack.

For a project on stack usage, start with the same expression compiler. Literals and variables require one extra slot. Suppose the left operand of a difference uses at most $L$ new slots and the right at most $R$. After the left finishes, one left value remains above the original stack. The right evaluation can therefore use $1+R$ slots above that original stack. Immediately before subtraction there are two values, and afterward one. Under assumption $R\ge1$, the maximum is already covered by $1+R$. Thus the recurrence for additional depth is $\max(L,1+R)$. The right inner difference of $x-(6-2)$ has additional depth 2, so the entire expression peaks at 3. This matches the hand calculation’s stack $[2,6,10,99,78]$, which grows from length 2 to length 5. Formalizing the bound requires quantifying over the height of every intermediate stack on the execution path, in addition to comparing final stacks.

<a id="반례와-가정"></a>

## Counterexamples and Assumptions

If the induction hypothesis guarantees correctness only from an empty stack, the difference case cannot handle right code beginning with the left value already on the stack. Testing from an empty stack also fails to establish preservation below the top. For example, a target instruction that clears the existing stack and pushes the desired value looks correct from empty but destroys the continuation’s inputs from a nonempty stack. Quantifying over arbitrary initial stacks excludes this change.

Missing the subtraction operand order can yield target result 0 for literals 8 and 3. Degenerate input $e-e$ and tests with both operands equal to zero cannot distinguish the bug. When branches and jumps are added, reconsider whether this form of list concatenation can describe where continuation code starts. If a jump’s target depends on an absolute address or relative offset, include code layout and the program counter explicitly in the theorem. With state updates and external effects, replace the assumption that both sides read the same initial environment with a relation between stores and preservation of output traces.

<a id="뒤-코드가-실패하는-가장-작은-예"></a>

### A Minimal Example of Continuation Failure

Run literal 0 on an empty stack and append one subtraction instruction. After the expression, the stack is $[0]$, so the compiled segment ran successfully. The continuation’s subtraction then fails for lack of a second value. Thus the entire run cannot be guaranteed to succeed for arbitrary continuation code. The right-hand side $\mathsf{run}_\rho([\mathsf{sub}],[0])$ fails for the same reason, preserving the continuation equality. The example locates the boundary of the successful execution guarantee at the end of the compiled expression.

Change the initial stack to $[4]$, so expression compilation produces $[0,4]$. The continuation subtraction computes $4-0$ and changes the final stack to $[4]$. Since the continuation uses an existing stack value, preserving the initial stack with one result on top is a contract for the state after the expression segment. The continuation in right-hand side $\mathsf{run}$ determines the subsequent effects.

<!-- vnext-upgrade:scope-start -->

| Dropped Premise | Where the Proof Breaks | Concrete Counterexample |
| --- | --- | --- |
| Fix initial stack to **`s = []`** in the induction statement | Right operand `r` of `sub l r` starts on non-empty stack `[eval ρ l]`, rendering `ihR` unusable | A buggy instruction that wipes the caller's stack before pushing its result would still pass an empty-stack spec |
| Omit continuation **`++ tail`** (induct on `run ρ (compile e) s` directly) | No rewrite rule isolates the prefix `compile l` inside `compile l ++ compile r ++ [sub]` | Induction gets stuck at `sub l r` because `run` cannot be split across `++` without a suffix lemma |
| Pop **`l :: r :: s` in reversed order** in `sub` | Stack after `ihL, ihR` is `eval ρ r :: eval ρ l :: s`, producing `eval ρ r - eval ρ l` instead of `eval ρ l - eval ρ r` | On $e = 8 - 3$, source evaluates to $5$ while `push 8; push 3; sub` computes $3 - 8 = 0$ |

<!-- vnext-upgrade:scope-end -->

<a id="lean-검증"></a>

## Lean Verification

<!-- vnext-upgrade:lean-start -->

**Proof strategy.** The single most important technique in stack-compiler verification is **strengthening the induction hypothesis**. Even though `compilerCorrect` mentions no trailing code, prove `compileSuffix` over `compile e ++ tail` and arbitrary `s` via `induction e generalizing tail s`. Once `List.append_assoc` and `List.singleton_append` right-associate the instruction list in the `sub l r` case, `rw [ihL, ihR]` followed by `rfl` finishes in three lines. Replicating the exact same suffix pattern on `symbolic` yields `symbolicSuffix` and `validatesCompiler`, leaving `optimizedCorrect` as a two-rewrite corollary without any further induction.

**Verified declarations (`PLDeep.TB6`)** · [`compileSuffix`](../lean/PLDeep/TB6.lean#compileSuffix) · [`compilerCorrect`](../lean/PLDeep/TB6.lean#compilerCorrect) · [`symbolicSuffix`](../lean/PLDeep/TB6.lean#symbolicSuffix) · [`validatesCompiler`](../lean/PLDeep/TB6.lean#validatesCompiler) · [`compileFolded`](../lean/PLDeep/TB6.lean#compileFolded) · [`optimizedCorrect`](../lean/PLDeep/TB6.lean#optimizedCorrect) · [`targetDeterministic`](../lean/PLDeep/TB6.lean#targetDeterministic) · [`targetRunStep`](../lean/PLDeep/TB6.lean#targetRunStep) · [`targetRunPath`](../lean/PLDeep/TB6.lean#targetRunPath)

<!-- vnext-upgrade:lean-end -->

The [chapter module](../lean/PLDeep/TB6.lean) reuses syntax, compilation, and transitions from `TB3` and execution, normalization, and symbolic execution from `TB5`. In the central theorem below, `induction e generalizing tail s` changes the continuation and stack so both operand hypotheses can be used. `List.singleton_append` exposes the head instruction in a singleton-list append. The first `rw` then applies the left code’s theorem and the next `rw` the right code’s. At the final `rfl` the `sub` instruction and source subtraction reduce to the same calculation.

```lean
theorem compileSuffix (ρ : Env) (e : Expr) (tail : List Instr) (s : Stack) :
    run ρ (compile e ++ tail) s = run ρ tail (eval ρ e :: s) := by
  induction e generalizing tail s with
  | lit _ | var _ => rfl
  | sub l r ihL ihR =>
    simp only [compile, List.append_assoc, List.singleton_append]
    rw [ihL, ihR]
    rfl
```

`compilerCorrect` chooses an empty continuation and uses the empty-code rule of `run`. `symbolicSuffix` uses symbolic stacks and normalization in the same induction, and `validatesCompiler` substitutes it into the validator definition. At `optimizedCorrect`, unfold the optimizing compiler and use ordinary compiler correctness and normalization soundness once each. `targetRunStep` and `targetRunPath` relate functional and relational execution of the same machine. The following theorem separates the first step from the remaining path and composes their equalities.

```lean
theorem targetRunPath {ρ : Env} {a b} (h : Star (Target ρ) a b) :
    run ρ a.1 a.2 = run ρ b.1 b.2 := by
  induction h with
  | nil => rfl
  | cons first _ ih => exact (targetRunStep first).trans ih
```

<a id="연습"></a>

## Exercises

<!-- vnext-upgrade:board-start -->

:::proof-exercise Board Proof Exercise · Full Proof of `compileSuffix` and `optimizedCorrect` via Continuation Generalization
Using $\mathsf{compile}(l-r) = \mathsf{compile}(l) \mathbin{++} \mathsf{compile}(r) \mathbin{++} [\mathsf{sub}]$ and $\mathsf{run}_\rho(\mathsf{sub}::k,\; r::l::s) = \mathsf{run}_\rho(k,\; (l-r)::s)$, prove on paper that (1) for all $e, \mathit{tail}, s$, $\mathsf{run}_\rho(\mathsf{compile}(e) \mathbin{++} \mathit{tail}, s) = \mathsf{run}_\rho(\mathit{tail}, \mathsf{eval}_\rho(e) :: s)$, and (2) combine this with `normalizeSound` to derive $\mathsf{run}_\rho(\mathsf{compile}(\mathsf{normalize}(e)), s) = \mathsf{some}(\mathsf{eval}_\rho(e) :: s)$.

<details><summary>Hint</summary>

Write down the exact $(\mathit{tail}_1, s_1)$ passed to $\mathrm{IH}_l$ and $(\mathit{tail}_2, s_2)$ passed to $\mathrm{IH}_r$ in the $l - r$ case, then specialize $\mathit{tail} = []$ and instantiate $e := \mathsf{normalize}(e)$.

</details>

<details><summary>Proof outline</summary>

1. Induct on $e$ with predicate $P(e) := \forall \mathit{tail}\,s,\; \mathsf{run}_\rho(\mathsf{compile}(e)\mathbin{++}\mathit{tail}, s) = \mathsf{run}_\rho(\mathit{tail}, \mathsf{eval}_\rho(e)::s)$; literals and variables close by unfolding `run` once.
2. For $l-r$, reassociate into $\mathsf{compile}(l) \mathbin{++} (\mathsf{compile}(r) \mathbin{++} (\mathsf{sub} :: \mathit{tail}))$, instantiate $\mathrm{IH}_l$ at $(\mathsf{compile}(r) \mathbin{++} (\mathsf{sub}::\mathit{tail}),\; s)$ and $\mathrm{IH}_r$ at $(\mathsf{sub}::\mathit{tail},\; \mathsf{eval}_\rho(l)::s)$, then reduce `sub` to $\mathsf{run}_\rho(\mathit{tail},\; \mathsf{eval}_\rho(l-r)::s)$ (`compileSuffix`).
3. Specialize $\mathit{tail} = []$ to obtain `compilerCorrect`, apply it to $\mathsf{normalize}(e)$, and rewrite with `normalizeSound` (`optimizedCorrect`).

</details>
:::

<!-- vnext-upgrade:board-end -->

1. Starting from stack $[17]$, write the code and final stack for $3-9$.

<details><summary>Solution</summary>

Run `push 3; push 9; sub`. The intermediate stacks are $[3,17]$ and $[9,3,17]$. Truncated subtraction gives final stack $[0,17]$.

</details>

2. In the difference proof, give the actual stack and trailing code passed to the induction hypothesis for the right operand.

<details><summary>Solution</summary>

The stack is $\mathsf{eval}_\rho(l)::s$ and the trailing code is $[\mathsf{sub}]\mathbin{++}k$. The value on that stack comes from using the left induction hypothesis to handle the left code first.

</details>

3. If you add an addition expression, what changes in the addition case of the continuation specification proof?

<details><summary>Solution</summary>

Compilation appends `add` after the two compiled operands. The stack semantics reads the two values and pushes their sum. Using the two induction hypotheses works the same way, and the final calculation must agree with source addition. Testing only addition will not detect mistakes in subtraction operand order.

</details>

4. To prove validator acceptance for the original compiler, do you supply every environment to symbolic execution?

<details><summary>Solution</summary>

Symbolic execution pushes variable expressions to cover all environments. The acceptance theorem is a structural equality on symbolic values. Concretize the values in an arbitrary environment only in the semantic soundness theorem.

</details>

5. Show in Lean an example where optimized code preserves the values of an arbitrary initial stack, and check how the path theorem gives the same result.

<details><summary>Solution</summary>

The first proof applies `optimizedCorrect` to a concrete source and arbitrary stack. The second unfolds `compileFolded e` into ordinary compilation of the normalized expression. Apply `compiledTrace` to that expression to get a path, and use `targetRunPath` for an execution equality. Evaluate the final empty code and use `normalizeSound` to match the top of the stack to the original expression value. [Lean solution](../lean/PLDeep/Solutions/TB6.lean)

</details>

6. Find two expressions with the same code length but different stack usage.

<details><summary>Solution</summary>

Group three literals as $((9-4)-2)$ and $(9-(4-2))$. Both yield three pushes and two subtractions, for length 5. In the first, the first difference reduces to one value before 2 is pushed, so at most two values sit above the initial stack. In the second, 4 and 2 are pushed in succession while 9 remains live, requiring at most three values. The code-length lemma alone cannot show the difference.

</details>

[Additional workbook exercises for TB-6](../workbook/tb-6.md)

<a id="용어풀이"></a>

## Glossary

| Korean | English | Meaning |
| --- | --- | --- |
| 정확성 명세 | correctness specification | A mathematical relationship that execution before and after compilation must satisfy. |
| 계속 코드 | continuation code | A list of instructions to execute after the compiled segment. |
| 스택 하단 보존 | stack preservation | Expression evaluation adds its result to the top while retaining the existing stack. |
| 결정적 전이 | deterministic transition | A transition relation with at most one successor per state. |
| 정규화 | normalization | Compute a standard form of an expression by specified meaning-preserving rules. |

<a id="출처와-더-읽기"></a>

## Sources and Further Reading

- *Programming Languages*, an open PL textbook, Appendix A.1, Theorem A.1.2 and Corollary A.1.4. An expression compilation proof distinguishing stack execution from code position. [Repository](https://github.com/Maokami/programming-languages/blob/main/verso/PLBook/AppA1.lean)
- Tobias Nipkow and Gerwin Klein, *Concrete Semantics*, §3.3 on compiling arithmetic expressions to a stack machine and §8.3 on compilation with a program counter. Compare correctness theorems using arbitrary initial stacks. [Open author copy](https://concrete-semantics.org/concrete-semantics.pdf)
- Xavier Leroy, *A Formally Verified Compiler Back-end*, *Journal of Automated Reasoning*, 2009. Connecting intermediate representations and simulations. [Open author copy](https://arxiv.org/abs/0902.2137)

<a id="학습-점검"></a>

### Check Your Understanding

- [ ] Identify where the environment and initial stack are used in expression evaluation and stack execution.
- [ ] Derive subtraction operand order and when the continuation is executed.
- [ ] Distinguish the execution forms guaranteed by Lean’s `compilerCorrect` and `targetRunPath`.
- [ ] Give one additional kind of state and one additional observation that Leroy’s compiler must handle.
