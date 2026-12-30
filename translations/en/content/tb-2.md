<!-- source-sha256: 29c96f5244edf0a68dda61df7ddf1b10243388df27adb4557d73da58547dd3eb -->
<a id="표시-의미론과-효과-심화"></a>

# Advanced Denotational Semantics and Effects

<!-- vnext-upgrade:top-start -->

:::chapter-guide
*In this chapter.* Part III · Advanced Research Track TB (Chapter 2/6). Design the trace-preserving observation space $O = \mathsf{List}\,\mathsf{Nat} \times \mathsf{Option}\,\mathsf{Nat}$ (`Observation`) that retains output emitted prior to failure, prove two-way computational adequacy (`sound`, `complete`, `adequate`) and sequencing compositionality (`Seq`, `bindObs`, `compositional`), and analyze full abstraction and streaming divergence.

*Prerequisites.* Domain and fixed-point semantics from [M6-2](m6-2.md) together with monadic effect composition from [M6-3](m6-3.md).

*Next.* [TB-3 Compositional Semantics and Simulation](tb-3.md) develops small-step forward/backward simulation with anti-stuttering rank measures for compiler correctness.
:::

**Lean 4** · [`PLDeep.TB2`](../lean/PLDeep/TB2.html) ([`.lean`](../lean/PLDeep/TB2.lean) · 10 declarations · zero `sorry`) · [Solutions](../lean/PLDeep/Solutions/TB2.html) · [Workbook](../workbook/tb-2.md)

:::key-terms
| Term | Symbol | Core Meaning | Lean 4 Formalization |
| --- | --- | --- | --- |
| Trace-preserving observation | $O = \mathsf{List}\,\mathsf{Nat} \times \mathsf{Option}\,\mathsf{Nat}$ | Places the trace product outside `Option` so output emitted before `fail` (`none`) survives | `Prog`, `Observation`, `denote` |
| Compositionality | $D(\mathrm{Seq}\,p\,k) = \mathrm{bindObs}(D(p),\; n \mapsto D(k(n)))$ | Determines the denotation of a sequence purely from the denotations of its parts via `bindObs` | `Seq`, `bindObs`, `compositional` |
| Computational adequacy | $\mathrm{Eval}\,p\,o \;\Longleftrightarrow\; \mathrm{denote}\,p = o$ | Joins operational soundness (`⇒`) and denotational completeness (`⇐`) at observable outcomes | `Eval`, `sound`, `complete`, `adequate` |
| Full abstraction | $D(p) = D(q) \;\Longleftrightarrow\; \forall C,\; C[p] \simeq_{\mathrm{obs}} C[q]$ | Requires denotational equality to match contextual equivalence in both directions without extra internal distinctions | Observation boundary after handlers |
:::

<!-- vnext-upgrade:top-end -->

<a id="이-장에서-할-일"></a>

## What You Will Do in This Chapter

Comparing denotational semantics starts with choosing observations. A model that distinguishes only normal values and exceptions can lose output emitted just before an exception. We construct a language that observes both output and the outcome of termination, then prove that its denotational semantics is compositional and agrees with its operational semantics. We apply the monadic composition from [M6](m6-3.md) to computations with both exceptions and logging, and consider how to distinguish values, exceptions, and divergence when adding recursion. Of the ten hours, spend two choosing observations and an effect model, two on hand calculations and compositionality, two on adequacy and recursion, three on Lean and exercises, and one constructing counterexamples that distinguish observations.

<a id="원리"></a>

## Principles

<!-- vnext-upgrade:principles-top-start -->

**Worked warm-up example.** Sequence $p = \mathsf{emit}(4, \mathsf{ret}(7))$ with $k(n) = \mathsf{emit}(n, \mathsf{fail})$. Since $D(p) = ([4], \mathrm{some}\,7)$ and $D(k(7)) = ([7], \mathrm{none})$, `bindObs` concatenates the two traces and propagates failure to yield $([4, 7], \mathrm{none})$. Evaluating syntactic `Seq p k` $= \mathsf{emit}(4, \mathsf{emit}(7, \mathsf{fail}))$ under `Eval` produces the exact same pair $([4, 7], \mathrm{none})$, preserving both markers emitted before the exception.

:::annotated-formula Sequencing Compositionality and Operational–Denotational Adequacy (`compositional`, `adequate`)
$$
\underbrace{D(\mathrm{Seq}\,p\,k) = \mathrm{bindObs}(D(p),\; n \mapsto D(k(n)))}_{\text{(1) Compositionality (\texttt{compositional})}} \qquad \mathrm{bindObs}((t,r), f) = \begin{cases} (t, \mathrm{none}) & (r = \mathrm{none}) \\ (t \mathbin{++} u, r') & (r = \mathrm{some}\,n,\; f(n)=(u,r')) \end{cases} \qquad \underbrace{\mathrm{Eval}\,p\,o \;\Longleftrightarrow\; D(p) = o}_{\text{(2) Adequacy (\texttt{adequate})}}
$$
1. **Effect layering choice**: In `List Nat × Option A`, a failed prefix `(t, none)` bypasses continuation $f$ while retaining trace $t$, and in the `emit` branch list associativity $(a :: t) \mathbin{++} u = a :: (t \mathbin{++} u)$ closes compositionality ①.
2. **Two-way adequacy (②)**: `sound` (`Eval p o → D(p) = o`) inducts on the operational derivation, while `complete` (`Eval p (D(p))`) inducts on program syntax `p` and transports along `D(p) = o` (`h ▸ complete p`).
3. **Bridge to contextual equivalence**: Given $D(p) = D(q)$, compositionality ① yields $D(C[p]) = D(C[q])$ for every context $C$, and adequacy ② converts that denotational equality into $\mathrm{Eval}\,C[p]\,o \leftrightarrow \mathrm{Eval}\,C[q]\,o$.
:::

:::diagram tb-2-denotational-adequacy
Computational adequacy bridge linking operational evaluation `Eval p o` and compositional denotation `denote p = o` via `sound` and `complete` over trace-preserving observations $O = \mathsf{List}\,\mathsf{Nat} \times \mathsf{Option}\,\mathsf{Nat}$, yielding contextual equivalence together with `compositional`.
:::

<!-- vnext-upgrade:principles-top-end -->

In an effectful denotational semantics, term $e$ in context $\Gamma$ takes environment $\rho$ and returns effectful computation $M A$. What goes into $M$ depends on what the language exposes outside the program. If the order of logged events matters, use an ordered list. If logs are treated as observations outside the model, the internal semantics may erase them. This chapter observes natural-number results, whether an exception occurred, and the sequence of natural-number markers emitted externally. First define how sequencing propagates these observations, then compare with the operational rules.

Small programs take three forms: $\mathsf{ret}(n)$, $\mathsf{emit}(a,p)$, and $\mathsf{fail}$. The second emits marker $a$ and continues with program $p$. The semantic space is $O=\mathsf{List}\,\mathsf{Nat}\times \mathsf{Option}\,\mathsf{Nat}$. `some n` denotes success and `none` failure. Since these programs are finite and loop-free, an execution yielding `none` terminates in failure. Semantic function $D$ gives returns $([],\mathrm{some}(n))$ and failures $([],\mathrm{none})$. If $D(p)=(t,r)$, then $D(\mathsf{emit}(a,p))=(a::t,r)$. In this definition the log is always retained alongside the result.

Sequential composition $p\mathbin{\gg=}k$ runs $k(n)$ only on normal return. After an initial event `emit` it sequences the rest of the computation, and after `fail` it propagates the failure. Observation bind returns $(t,\mathrm{none})$ unchanged in case $(t,\mathrm{none})$. In case $(t,\mathrm{some}(n))$, if $k$ denotes $(u,r)$, bind returns $(t\mathbin{++}u,r)$. The compositionality theorem for this sequencing operation is $D(p\mathbin{\gg=}k)=\mathsf{bindObs}(D(p),n\mapsto D(k(n)))$. The first program’s observation and the continuation’s observation function suffice to compute the whole observation. In the return case, prepending the empty log has no effect, giving $D(k(n))$. In the failure case the same result is returned without running the continuation. In the output case, first apply the induction hypothesis to the composition of the tail. If the tail observation is $(t,\mathrm{none})$, prepend $a$ to its existing log $t$ to get $(a::t,\mathrm{none})$ directly. If the tail succeeds, append the continuation log $u$. List equality $(a::t)\mathbin{++}u=a::(t\mathbin{++}u)$ makes the two calculations agree.

Extending this observation model to every return type $A$ gives $M A=\mathsf{List}\,\mathsf{Nat}\times\mathsf{Option}\,A$. Pure injection uses an empty log and a normal value, giving left identity. For right identity the failure branch stays the same, and the success branch appends only an empty log. For associativity there are three cases: the first computation fails, the second fails, or both succeed. If the first fails, only its log appears. If the second fails, concatenate only the first two logs in order. If both succeed, keep the third computation’s result whether it succeeds or fails. The left log is $(t\mathbin{++}u)\mathbin{++}v$ and the right log is $t\mathbin{++}(u\mathbin{++}v)$, equal by associativity of list concatenation. Another representation, such as `Option (List Nat × A)`, makes earlier logs inaccessible on failure. The choice determines how the language’s effects respond to failure.

<a id="적합성의-두-방향"></a>

### Both Directions of Adequacy

The big-step operational judgment $p\Downarrow(t,r)$ records event order and the result. `ret` and `fail` are base rules, and $p\Downarrow(t,r)$ entails $\mathsf{emit}(a,p)\Downarrow(a::t,r)$. Soundness of the denotation is $p\Downarrow o\Rightarrow D(p)=o$ and completeness is $D(p)=o\Rightarrow p\Downarrow o$. Names for the directions vary with the judgment being described, so read the equations as well. Induct on the operational derivation for the first direction. The base cases reduce by definition. In the output branch, use the equality from the subderivation to replace $D(p)$ by $(t,r)$. For the second direction, first prove $p\Downarrow D(p)$ for every program. Assume it for the tail of an output program and decompose the tail’s denotation into a pair. This directly supplies the premise of the output rule. The given equality transports the final observation to yield the required judgment.

Adequacy connects closed programs with their chosen observations. Full abstraction says that denotational equivalence coincides exactly with equivalence as observed by contexts. Combining compositionality and adequacy gives one direction: placing subterms with equal denotations into a context gives equal overall denotations and equal observations. Conversely, when two terms of the same type have different denotations, find a closing context whose public observations distinguish the terms. Here a closed program exposes the entire denotational pair, so the empty context immediately distinguishes different denotations. If the model instead included the final internal heap and the language never exposed it, programs could differ in denotation while agreeing on every public observation. This chapter establishes equivalence for the chosen observations of a closed language. Full abstraction for richer contexts and all types requires additional definitions and theorems.

<a id="재귀와-스트리밍-관찰"></a>

### Recursion and Streaming Observations

When adding divergence, first distinguish an absence of observation from failure. Failure can be observed through exception handling or a termination event. An infinite loop never produces a normal result. Extending the model solely with a partial function that returns the log alongside a final result can leave both a program emitting markers forever and one silent forever undefined. If an external observer can see finite output prefixes as they occur, these behaviors must be distinguishable. Model finite trace prefixes or [interaction trees](tb-4.md) so output produced during divergence remains in the denotation.

Interpreting recursion via fixed points requires an order based on how much information is available. An undefined intermediate result may need to distinguish no output yet from an emitted log with no result afterward. Equip the domain of a recursive variable with a least element $\bot$ and least upper bounds of all increasing $\omega$-chains. In a function space, use the pointwise information order. Use continuity of effect operations to show that the right-hand side $F$ of the recursive equation is monotone and preserves suprema of increasing $\omega$-chains. Then a [least-fixed-point argument](m6-2.md) gives $\bigsqcup_{n\ge 0}F^n(\bot)$. One form of adequacy proof connects denotational approximations to finite executions for each finite observation. Given a normal result in a denotational approximation, build an execution by induction on fuel. Given an observation in a finite execution, choose sufficient fuel by the structure of its derivation. If infinite output and silence are distinct, two directions for termination results alone are insufficient. State a theorem about prefixes or traces themselves.

<a id="합성성을-이용하는-문맥-정리"></a>

### A Contextual Theorem from Compositionality

Restrict contexts with one program hole to three cases: the empty context $[\ ]$, a context preceded by output $\mathsf{emit}(a,C)$, and the context $C\mathbin{\gg=}k$ that passes the inner result to fixed $k$. Write $C[p]$ for plugging program $p$ into the hole. If $D(p)=D(q)$, the two programs give the same finite termination observations in these contexts. The lemma to establish is equality $D(C[p])=D(C[q])$ for all $C$.

For the empty context the initial assumption is the conclusion. For an output context the inner induction hypothesis equates the tail denotations. Decompose them into logs and results. Prepending the shared event $a$ gives equal first components and leaves the equal result components intact. For a sequential context rewrite both sides to observation binds by compositionality. Their first inputs are equal by induction, and the continuation function $n\mapsto D(k(n))$ is shared from the start. Therefore the binds coincide. Finally, given $C[p]\Downarrow o$, soundness yields $D(C[p])=o$. Use the contextual equality to turn it into $D(C[q])=o$ and completeness to obtain $C[q]\Downarrow o$. Swap the programs to obtain the reverse direction.

For these restricted contexts, the empty context already tests the entire denotation. Under the assumption that all contexts yield equal observations, choose $C=[\ ]$. $p\Downarrow D(p)$ is the derivation obtained in the completeness proof, so the same observation occurs for $q$. Soundness gives $D(q)=D(p)$. Thus observational equivalence over all the specified contexts coincides with denotational equality in this fragment. If an extended language has hidden results or open contexts, first reconsider whether the empty context still observes every semantic component.

<!-- vnext-upgrade:principles-bottom-start -->

| Axis | Trace-Preserving `List Nat × Option A` (`TB2`) | Rollback `Option (List Nat × A)` / Hidden-Component Models |
| --- | --- | --- |
| Output emitted before `fail` | Preserved inside `(trace, none)`, matching external I/O observations | Collapsed to `none`, erasing every event emitted prior to failure |
| Basis for monad laws | Empty-list identity `[]` plus associativity of list append `++` | `Option` short-circuiting plus list append (discarding traces on `none`) |
| Handler / system semantics | Models irreversible external output streams and audit logs | Models buffered transactional output rolled back on abort |
| Full-abstraction failure mode | Too fine if an outer handler silently discards logs from all observers | Compositionality itself fails if context-readable state is erased from $D$ |

<!-- vnext-upgrade:principles-bottom-end -->

<a id="작은-손계산과-유도"></a>

## Small Hand Calculations and Derivations

Compute $p=\mathsf{emit}(4,\mathsf{ret}(7))$ and $k(n)=\mathsf{emit}(n,\mathsf{fail})$. First obtain $D(p)=([4],\mathrm{some}(7))$, and the continuation denotes $D(k(7))=([7],\mathrm{none})$. Bind concatenates the logs, giving $([4,7],\mathrm{none})$. Composing the syntax directly preserves the leading `emit` and replaces the `ret 7` tail by $k(7)$ to produce $\mathsf{emit}(4,\mathsf{emit}(7,\mathsf{fail}))$. Apply the output rule twice to the innermost failure derivation $\mathsf{fail}\Downarrow([],\mathrm{none})$ to obtain the same observation. Both markers 4 and 7 must remain even though the outcome is failure.

Now start with $p'=\mathsf{emit}(4,\mathsf{fail})$ and sequence the same $k$. The first denotation is $([4],\mathrm{none})$, so $k$ does not run. In the syntax the tail failure remains, giving $p'$. Exceptions determine whether the earlier result allows the continuation to run. Retaining the log emitted before failure is a choice of this chapter’s observation model.

Transfer this adequacy proof pattern to state. Use judgment $s\vdash p\Downarrow(a,t)$ with input state $s$, returned value $a$, and new state $t$. Reading denotes $(s,s)$, and writing $v$ denotes $((),v)$. Write sequential syntax as `let x ← p; q` and induct on syntax while generalizing the environment and input state. In environment $\rho$ and state $s$, suppose first subterm $p$ denotes $(a,u)$. The first induction hypothesis yields its operational derivation with that value and state. For the second subterm $q$, extend the environment by $x\mapsto a$ and supply $u$ as initial state. The generalized second hypothesis provides the derivation at that environment and state, and the sequencing rule combines the two. In the reverse direction, the sequencing derivation provides intermediate value $a$ and state $u$. Via the two subderivations’ induction hypotheses, substitute them into denotational bind. Generalizing the environment and input state lets the second induction hypothesis apply to the updated state.

<a id="상태와-출력이-한-계산에-들어갈-때"></a>

### Combining State and Output in One Computation

Let the initial natural-number state be 2. The first computation reads the state and saves 2 in variable $x$. Next write $x+3$ to the state, read the current state, and save it in $y$. Finally output $x$ and $y$ in that order and return $y$. In a model recording return value, state, and trace together, the first read is $(2,2,[])$, the write is $((),5,[])$, and the second read is $(5,5,[])$. The two outputs leave state unchanged and add logs $[2]$ and $[5]$, respectively. The result is state 5, log $[2,5]$, and normal value 5. With a defective composition that passes an old state to the continuation, the second read would see 2. The log also changes to $[2,2]$, exposing damage to an effect component beyond the return value.

Read sequential evaluation in this state model as a relation. The first read derivation gives $(x,u)=(2,2)$. Substitute intermediate state $u$ and value $x$ into the write derivation to obtain next state $v=5$. The second read derivation then returns $(y,w)=(5,5)$ from $v$. Apply the remaining output and return rules at $x=2,y=5,w=5$ to produce the log and return value. At every use of the sequencing rule, the first derivation’s output state must exactly match the second’s input state. The function semantics passes precisely that value to the later computation, so each small equality corresponds to a premise of the big-step rule.

Inserting a failure immediately after the second write exposes a model choice. In a model that keeps state and logs separately from failure, the written 5 remains. A model that rolls back a failed computation to its entry state lets the handler observe the old 2 again. The language’s execution rules determine the choice. Trying to prove adequacy for the former with a denotation for the latter gives the same failure result but the wrong store equality.

<a id="반례와-가정"></a>

## Counterexamples and Assumptions

Replace the log with an unordered set. $\mathsf{emit}(1,\mathsf{emit}(2,\mathsf{ret}(0)))$ and $\mathsf{emit}(2,\mathsf{emit}(1,\mathsf{ret}(0)))$ then both denote $\{1,2\}$. If the operational semantics observes the trace directly, one trace is $[1,2]$ and the other $[2,1]$. A correspondence theorem requires explicitly projecting observations to sets before comparing denotations. Likewise, deleting duplicate events equates programs that output twice with programs that output once.

For another counterexample, give bind a default value 0 for the continuation even when the first computation fails. For $p=\mathsf{fail}$ and $k(0)=\mathsf{emit}(99,\mathsf{ret}(0))$, syntactic composition fails, while the altered observation bind produces marker 99 and success 0, breaking the compositionality equality. To handle failure with a default, add a handler to the syntax and express the choice in the evaluation rules. Treating failure and divergence as the same marker while allowing a failure handler to return normally from divergence would be inconsistent even with the chosen termination observations.

<a id="합성에서-필요한-관찰을-지우는-최소-예"></a>

### A Minimal Example of Erasing an Observation Needed for Composition

Suppose computations $p,q$ both return 0 without logging. $p$ sets one state cell to 1, and $q$ leaves it unchanged. The initial state is 0. Erasing the state from the denotation equates the two computations at success 0. But a fixed continuation $k$ that reads and returns the state makes $p\mathbin{\gg=}k$ yield 1 and $q\mathbin{\gg=}k$ yield 0. This refutes the claim that $D(p)$ and $D(q)$ can be defined by their return values alone and still use the same bind in general sequential composition. Check first whether a context can read a hidden component, then distinguish the information exposed by the denotation from the eventual external observation.

Treating all internally tracked state and logs as external can also make observation equivalence too strict. Suppose a handler discards every output event without emitting it, and the language permits no later request to retrieve the log. One computation discards 4 once then returns 7. The other returns 7 immediately. Their traces differ before handling, but their observations after handling agree. To revisit full abstraction in this setting, start from the observation boundary after handling.

<!-- vnext-upgrade:scope-start -->

| Dropped Premise | Where the Proof Breaks | Concrete Counterexample |
| --- | --- | --- |
| Alter `bindObs` to invoke $k(0)$ on a default value when the first program fails | Breaks `compositional` because `Seq .fail k` reduces syntactically to `.fail` | For $p = \mathsf{fail}$ and $k(0) = \mathsf{emit}(99, \mathsf{ret}\,0)$, syntax denotes `([], none)` while altered bind yields `([99], some 0)` |
| Erase final state from $D(p)$ in a stateful language while keeping general `Seq` | A continuation reading the mutated cell distinguishes programs with equal return values | Setting a cell to `1` then returning `0` vs just returning `0` diverge once piped into `read` |
| Add recursion using flat `(List Nat × Option A) ∪ {⊥}` under streaming observers | Collapses every nonterminating run to `⊥` regardless of emitted trace prefixes | A loop emitting markers forever becomes indistinguishable from a silent infinite loop without prefix domains or `ITrees` (TB-4) |

<!-- vnext-upgrade:scope-end -->

<a id="lean-검증"></a>

## Lean Verification

<!-- vnext-upgrade:lean-start -->

**Proof strategy.** For the completeness half of `adequate` (`denote p = o → Eval p o`), avoid inducting with an arbitrary `o` directly; instead prove the canonical lemma `complete (p : Prog) : Eval p (denote p)` by structural induction on `p`, destructing `cases eq : denote p` into `(trace, result)` in the `emit` case so `Eval.emit` applies cleanly, then transport along `h : denote p = o` via `h ▸ complete p`. For `compositional`, induct on `p`; in the `emit a p` branch, rewrite by `ih` and split `denote p` into `(trace, none)` and `(trace, some n)`, after which both branches reduce definitionally by `rfl`.

**Verified declarations (`PLDeep.TB2`)** · [`Prog`](../lean/PLDeep/TB2.lean#Prog) · [`Observation`](../lean/PLDeep/TB2.lean#Observation) · [`denote`](../lean/PLDeep/TB2.lean#denote) · [`Eval`](../lean/PLDeep/TB2.lean#Eval) · [`sound`](../lean/PLDeep/TB2.lean#sound) · [`complete`](../lean/PLDeep/TB2.lean#complete) · [`adequate`](../lean/PLDeep/TB2.lean#adequate) · [`Seq`](../lean/PLDeep/TB2.lean#Seq) · [`bindObs`](../lean/PLDeep/TB2.lean#bindObs) · [`compositional`](../lean/PLDeep/TB2.lean#compositional)

<!-- vnext-upgrade:lean-end -->

In the [chapter module](../lean/PLDeep/TB2.lean), `Observation` pairs the log with a normal value or failure. `sound` inducts on the constructors of a proof of `Eval`. `complete` inducts on program structure to derive a judgment whose observation is the computed result. Decompose the tail `denote p` into a pair because the output rule takes the log and result as separate inputs.

```lean
theorem adequate (p : Prog) (o : Observation) : Eval p o ↔ denote p = o :=
  ⟨sound, fun h => h ▸ complete p⟩
```

In the next theorem, unfolding the output branch exhibits a common prefix in the two denotational calculations. Use the induction hypothesis to replace `denote (Seq p k)` with a composition of tail observations, then split on success or failure. Lean compares the two log lists by their constructor definitions. The module has neither in-flight I/O nor computations with infinite prefixes, so the theorem concerns finite termination observations.

```lean
theorem compositional (p : Prog) (k : Nat → Prog) :
    denote (Seq p k) = bindObs (denote p) (fun n => denote (k n)) := by
  induction p with
  | ret n => cases denote (k n) <;> rfl
  | fail => rfl
  | emit a p ih =>
    change (let (tr, v) := denote (Seq p k); (a :: tr, v)) =
      bindObs (let (tr, v) := denote p; (a :: tr, v)) (fun n => denote (k n))
    rw [ih]
    cases denote p with
    | mk trace result => cases result <;> rfl
```

<a id="연습"></a>

## Exercises

<!-- vnext-upgrade:board-start -->

:::proof-exercise Board Proof Exercise · Denotational Completeness (`complete`) and Sequencing Compositionality (`compositional`)
Over `Prog` (`ret n`, `emit a p`, `fail`), prove by structural induction on $p$ that (1) `Eval p (denote p)` holds—and hence `Eval p o ↔ denote p = o` assuming `sound`—and (2) `denote (Seq p k) = bindObs (denote p) (fun n => denote (k n))` for all $p$ and $k$.

<details><summary>Hint</summary>

In (1) at `emit a p`, destruct `denote p` into `(trace, result)` so `Eval.emit` applies; in (2) at `emit a p`, apply the induction hypothesis and split `result` into `none` vs `some n` to check how leading `a :: _` commutes past `bindObs`.

</details>

<details><summary>Proof outline</summary>

1. (`complete`) Induct on `p`. Base cases `ret n` and `fail` reduce directly to `Eval.ret` and `Eval.fail`. For `emit a p`, split `denote p = (trace, result)`, rewrite `ih` to `Eval p (trace, result)`, and apply `Eval.emit` to obtain `Eval (.emit a p) (a :: trace, result)`; rewriting along `denote p = o` yields `adequate`.
2. (`compositional` bases) At `ret n`, `bindObs ([], some n) _` prepends `[]` and reconstructs `denote (k n)`. At `fail`, both sides reduce to `([], none)`.
3. (`compositional` step) At `emit a p'`, rewrite `denote (Seq p' k)` by `ih` and split `denote p'`: for `(tr, none)` both sides evaluate to `(a :: tr, none)`, and for `(tr, some n)` with `denote (k n) = (u, r)` both sides reduce to `(a :: tr ++ u, r)`.

</details>
:::

<!-- vnext-upgrade:board-end -->

1. Compute $D(\mathsf{emit}(4,\mathsf{emit}(4,\mathsf{fail})))$.

<details><summary>Solution</summary>

Prepend 4 twice to the log of the failure observation $([],\mathrm{none})$. The result is $([4,4],\mathrm{none})$.

</details>

2. Which calculation in this chapter changes if two logs are combined but a failure in the second computation erases both logs?

<details><summary>Solution</summary>

Sequencing $\mathsf{emit}(4,\mathsf{ret}(7))$ with $\mathsf{emit}(7,\mathsf{fail})$ produces an observation containing only failure in the new model. The existing denotation includes log $[4,7]$.

</details>

3. Choose an observation under which output followed by normal termination has the same denotation as normal termination with an empty log.

<details><summary>Solution</summary>

Project to result $\mathsf{Option}\,\mathsf{Nat}$ alone. Then two programs with the same normal result are indistinguishable. Apply the same projection to operational results to state adequacy.

</details>

4. If you add a handler that catches failure and terminates normally, what can happen to the previous log?

<details><summary>Solution</summary>

For output already emitted externally, preserve its order and append the handler’s new log. In a model with reversible records, such as a transaction log, discarding the failed part’s log is another option. Make the same choice in the operational and denotational semantics.

</details>

5. In Lean, derive the operational judgment for the sequence that logs 4 and 7 and then fails.

<details><summary>Solution</summary>

Compute the observation equality and apply `adequate` from right to left. [Lean solution](../lean/PLDeep/Solutions/TB2.lean)

</details>

6. Put a general program $p$ in a context that records output event 9, then prefix the program with a normal return with an empty log. Explain why the observations agree even if $p$ contains an exception.

<details><summary>Solution</summary>

Binding a pure return prepends only an empty log and passes the value to the continuation. The continuation ignores its input and always produces $p$, so its denotation is $D(p)$. If $p$ fails, its failure and the accumulated log are preserved. Prepending event 9 to both observations gives equal results, so adequacy gives equal execution observations too.

</details>

[Additional workbook exercises for TB-2](../workbook/tb-2.md)

<a id="용어풀이"></a>

## Glossary

| Korean | English | Meaning |
| --- | --- | --- |
| 관찰 | observation | A result or event that the language semantics specifies as available externally. |
| 합성성 | compositionality | The meaning of the whole is determined by the meanings of its parts and how they are combined. |
| 적합성 | adequacy | A theorem connecting denotational and operational observations. |
| 완전 추상성 | full abstraction | Denotational equivalence coincides with the chosen contextual observational equivalence. |
| 트레이스 | trace | An ordered record of externally observable events in an execution. |

<a id="출처와-더-읽기"></a>

## Sources and Further Reading

- Glynn Winskel, *The Formal Semantics of Programming Languages*. The relation between IMP’s denotational and operational semantics. [1993 edition bibliographic entry](https://katalog.bibliothek.kit.edu/bib/92515)
- Eugenio Moggi, *Notions of Computation and Monads*, *Information and Computation*, 1991. The distinction between computations and values and a model of effects. [Paper](https://doi.org/10.1016/0890-5401(91)90052-4)
- Gordon Plotkin and Matija Pretnar, *Handling Algebraic Effects*, *Logical Methods in Computer Science*, 2013. Models of effect operations and handlers. [Paper](https://lmcs.episciences.org/705)

<a id="학습-점검"></a>

### Check Your Understanding

- [ ] Write down what compositionality, adequacy, and full abstraction each relate.
- [ ] Trace the second computation and the trace of a sequence when its first computation fails.
- [ ] Explain the soundness and completeness directions of Lean’s `adequate`.
- [ ] Compare Winskel’s denotational semantics with this chapter to see the scope of observations required by adequacy and full abstraction.
