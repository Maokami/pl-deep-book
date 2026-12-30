<!-- source-sha256: a4d14b71585bc15c692e488dbb7e8773c1e5c2c10c0cf1e0ddf548a5184fb8b6 -->
<a id="tb-2-표시-의미론과-효과-심화-추가-연습"></a>

# TB-2 Advanced Denotational Semantics and Effects · Additional Exercises

[Main chapter TB-2](../content/tb-2.md)

<a id="1-손-계산유도-2"></a>

## 1. Hand Calculation and Derivation · ★2

<details>
<summary>Question</summary>

Apply marker-changing function $R_f(t,r)=(\mathrm{map}\,f\,t,r)$ to observations. For arbitrary $f:\mathsf{Nat}\to\mathsf{Nat}$, derive $R_f(\mathsf{bindObs}(o,K))=\mathsf{bindObs}(R_f(o),n\mapsto R_f(K(n)))$.

</details>

<details>
<summary>Hint</summary>

Split on success or failure of the first observation. In the success case use the relation between list map and concatenation.

</details>

<details>
<summary>Solution</summary>

When $o=(t,\mathrm{none})$, both sides give $(\mathrm{map}\,f\,t,\mathrm{none})$ without using the continuation. When $o=(t,\mathrm{some}(n))$ and $K(n)=(u,r)$, the result components are both $r$. The left log is $\mathrm{map}\,f\,(t++u)$ and the right log is $(\mathrm{map}\,f\,t)++(\mathrm{map}\,f\,u)$. The equality follows by induction on $t$. For the empty list, both sides are $\mathrm{map}\,f\,u$. For $t=a::s$, both heads are $f(a)$ and the tails agree by induction.

</details>

<a id="2-손-계산유도-3"></a>

## 2. Hand Calculation and Derivation · ★3

<details>
<summary>Question</summary>

In the finite language, set $C[p]=\mathsf{emit}(a,p\mathbin{\gg=}k)$ and suppose $D(k(n))=([n],\mathrm{some}(0))$. Derive a procedure to recover $D(p)$ from $D(C[p])$ alone, and show that two programs with equal observations in this context have equal original observations.

</details>

<details>
<summary>Hint</summary>

Remove the common head and inspect the termination result. On success the continuation’s marker is the last element of the log.

</details>

<details>
<summary>Solution</summary>

For $D(p)=(t,\mathrm{none})$, the full observation is $(a::t,\mathrm{none})$, so just remove head $a$. For $D(p)=(t,\mathrm{some}(n))$, the full observation is $(a::(t++[n]),\mathrm{some}(0))$. The list after removing head $a$ is nonempty. Its last entry is $n$ and everything before that is $t$, so recover $(t,\mathrm{some}(n))$. Failure and success of the whole result distinguish the cases, each of which has a unique recovery. Thus equal whole observations give equal original observations.

</details>

<a id="3-손-계산유도-2"></a>

## 3. Hand Calculation and Derivation · ★2

<details>
<summary>Question</summary>

Define approximations to recursive computation $X=\mathsf{emit}(6,X)$ by $x_0=([],?)$ and $x_{i+1}=(6::t,?)$, with $x_i=(t,?)$. $?$ means termination has not yet been observed. Order the logs by prefix and allow infinite lists. Find each approximation’s log and the least upper bound of the log chain. Give a finite observation distinguishing this computation from silent divergence.

</details>

<details>
<summary>Hint</summary>

Relate the approximation number to log length.

</details>

<details>
<summary>Solution</summary>

The log of $x_i$ lists 6 exactly $i$ times. At $i=0$ it is empty by definition, and each new stage prepends one 6. All approximation logs are prefixes of infinite list $6,6,6,\ldots$, making it an upper bound. For every $i$, any other upper bound must have 6 in its first $i$ positions. No finite list meets this condition, and for an infinite list every position is fixed to 6. Thus the stated infinite list is the least upper bound. Output prefix $[6]$ of length one is visible at $X$ but absent from silent divergence. No approximation includes a termination result.

</details>

<a id="4-반례-찾기-2"></a>

## 4. Find a Counterexample · ★2

<details>
<summary>Question</summary>

Consider projection $H(t,r)=(\mathsf{head?}(t),r)$ retaining only the first log marker. A modified bind is said to compute the projection of composition using only the first projected observation and the continuation’s projected observations for each return value. The question is whether this has a counterexample or can be shown impossible to refute. In the same setting, find a counterexample using instead projection $J(t,r)=(d(t),r)$ that retains only the difference between first and last markers. For logs of length 0 or 1 use $d(t)=0$, and otherwise use $d(t)=\text{last marker}-\text{first marker}$ with integer subtraction.

</details>

<details>
<summary>Hint</summary>

Singleton logs have difference 0. Consider what happens after appending the same marker to each.

</details>

<details>
<summary>Solution</summary>

With $p=\mathsf{emit}(2,\mathsf{ret}(0))$ and $q=\mathsf{emit}(5,\mathsf{ret}(0))$, both projections are $(0,\mathrm{some}(0))$. Use the same continuation function $k(n)=\mathsf{emit}(8,\mathsf{ret}(1))$ so its projected function is identical on both sides. But the composite logs are $[2,8]$ and $[5,8]$ respectively, giving projected outcomes $(6,\mathrm{some}(1))$ and $(3,\mathrm{some}(1))$. A bind using only $J$ would have to give different outputs on identical inputs, so it cannot exist. By contrast, $H$ distinguishes whether a log is empty. For a successful first computation, use the continuation log’s first marker only when the first log is empty. For failure, propagate the first projection unchanged.

</details>

<a id="5-반례-찾기-2"></a>

## 5. Find a Counterexample · ★2

<details>
<summary>Question</summary>

Add failure handler $p\mathbin{\mathsf{orElse}}q$. If $p$ succeeds, it skips $q$. On failure it retains the log of $p$ and runs $q$. The final observation pairs the log with the termination result. Refute commutativity using a pair that returns the same normal value in both orders but yields distinct logs.

</details>

<details>
<summary>Hint</summary>

Make one program emit a distinctive marker then fail, and make the other succeed immediately.

</details>

<details>
<summary>Solution</summary>

Take $p=\mathsf{emit}(3,\mathsf{fail})$ and $q=\mathsf{ret}(7)$. $p\mathbin{\mathsf{orElse}}q$ emits 3, fails, and recovers using $q$, giving $([3],\mathrm{some}(7))$. In $q\mathbin{\mathsf{orElse}}p$, $q$ succeeds immediately, leaving $p$ unexecuted and giving $([],\mathrm{some}(7))$. The normal values agree but the logs differ, refuting commutativity.

</details>

<a id="6-lean-증명-1"></a>

## 6. Lean Proof · ★1

<details>
<summary>Question</summary>

Prove in Lean that binding a failure observation is independent of the continuation function.

```lean
-- theorem exercise6 : ∀ (t : List Nat) (k₁ k₂ : Nat → PLDeep.TB2.Observation), PLDeep.TB2.bindObs (t, none) k₁ = PLDeep.TB2.bindObs (t, none) k₂
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

When the result is `none`, both binds compute definitionally to the same pair.

</details>

<details>
<summary>Solution</summary>

Both calls select the failure branch, which returns the same input log and failure regardless of the continuation. Close with `rfl`.

The verified proof is `exercise6` in [lean/PLDeep/Workbook/TB2.lean](../lean/PLDeep/Workbook/TB2.lean).

</details>

<a id="7-lean-증명-2"></a>

## 7. Lean Proof · ★2

<details>
<summary>Question</summary>

Prove in Lean that two big-step derivations for the same program yield the same observation.

```lean
-- theorem exercise7 : ∀ (p : PLDeep.TB2.Prog) (o₁ o₂ : PLDeep.TB2.Observation), PLDeep.TB2.Eval p o₁ → PLDeep.TB2.Eval p o₂ → o₁ = o₂
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Apply `PLDeep.TB2.sound` to each derivation and use their common denotation.

</details>

<details>
<summary>Solution</summary>

Reverse the soundness equality of the first derivation to go from its observation to the program denotation. Compose with the second derivation’s soundness equality to relate the observations.

The verified proof is `exercise7` in [lean/PLDeep/Workbook/TB2.lean](../lean/PLDeep/Workbook/TB2.lean).

</details>

<a id="8-lean-증명-3"></a>

## 8. Lean Proof · ★3

<details>
<summary>Question</summary>

In Lean, prove an inversion theorem removing one output prefixed to a tail program. If the whole observation is $(a::t,r)$, the tail must evaluate to $(t,r)$.

```lean
-- theorem exercise8 : ∀ (a : Nat) (p : PLDeep.TB2.Prog) (t : List Nat) (r : Option Nat), PLDeep.TB2.Eval (PLDeep.TB2.Prog.emit a p) (a :: t, r) → PLDeep.TB2.Eval p (t, r)
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Apply `cases` to the big-step evidence. Only the output constructor remains, and constructor matching on the indices determines the tail observation.

</details>

<details>
<summary>Solution</summary>

Decompose the big-step derivation. Since its program index is an output form, the return and failure constructors are excluded. Matching the output constructor’s observation index to the given pair leaves subevidence whose type is exactly the goal.

The verified proof is `exercise8` in [lean/PLDeep/Workbook/TB2.lean](../lean/PLDeep/Workbook/TB2.lean).

</details>
