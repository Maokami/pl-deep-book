<!-- source-sha256: 6c639ff37cb7cc8035f56b0cbe8e77a987ef8658098adfc568b0f801c97f52b7 -->
<a id="고급-논리적-관계"></a>

# Advanced Logical Relations

<!-- vnext-upgrade:top-start -->

:::chapter-guide
*In this chapter.* Part III · Advanced Research Track TB (Chapter 1/6). Resolve the circularity of contravariant recursive types ($\mu X.T$) and higher-order mutable store via step-indexing and Kripke possible worlds ($W \sqsubseteq W'$), proving downward closure (`down`), step congruence (`tickBoth`), boundary separation (`atOne`), and the all-index limit equivalence (`allIndices`) for indexed approximation (`Approx`) over `Delay` computations.

*Prerequisites.* Type-indexed logical relations and contextual equivalence from [M4-1](m4-1.md) and [M4-2](m4-2.md), together with Kripke world monotonicity from [W04](w04.md).

*Next.* [TB-2 Advanced Denotational Semantics and Effects](tb-2.md) establishes compositionality, computational adequacy, and full-abstraction boundaries for effectful programs combining logging and exceptions.
:::

**Lean 4** · [`PLDeep.TB1`](../lean/PLDeep/TB1.html) ([`.lean`](../lean/PLDeep/TB1.lean) · 7 declarations · zero `sorry`) · [Solutions](../lean/PLDeep/Solutions/TB1.html) · [Workbook](../workbook/tb-1.md)

:::key-terms
| Term | Symbol | Core Meaning | Lean 4 Formalization |
| --- | --- | --- | --- |
| Step-indexing | $\mathcal{V}_{n+1}(\mathsf{fold}\,v, \mathsf{fold}\,v') \iff \mathcal{V}_n(v, v')$ | Decreases observation budget $n+1 \to n$ across an execution step so recursive definitions remain well-founded even when $T[\mu X.T/X]$ grows | `Delay`, `Returns`, `Approx` |
| Downward closure | $m \le n \land E_n(l,r) \Rightarrow E_m(l,r)$ | Relatedness under budget $n$ automatically persists at every smaller observation budget $m$ | `down`, `tickBoth` |
| Kripke world & weakening | $W \sqsubseteq W' \Rightarrow \mathcal{V}_n^W(v,v') \to \mathcal{V}_n^{W'}(v,v')$ | Preserves value, reference, and function relatedness across future heap extensions | Universal $\forall W' \sqsupseteq W$ in arrows |
| All-index limit & approximation | $(\forall n,\; E_n(l,r)) \iff (\forall k\,v,\; l \Downarrow_k v \to \exists j,\; r \Downarrow_j v)$ | Instantiates $n := k+1$ to lift finite-budget approximation at every index into unbounded termination simulation | `allIndices`, `atOne` |
:::

<!-- vnext-upgrade:top-end -->

<a id="이-장에서-할-일"></a>

## What You Will Do in This Chapter

[Logical relations](m4-2.md) define the meaning of values and computations by type structure. Recursive types and higher-order store can cause an interpretation to refer back to the very definition under construction. This chapter shows how to justify recursion by decreasing the number of execution steps that can be observed, and how to extend semantic assumptions when storage is allocated. Of the ten hours, spend two reviewing the fundamental theorem and contextual approximation, two calculating indexed observations, two on models of recursion and store, three on Lean and exercises, and one summarizing the directions of monotonicity the relations require.

<a id="원리"></a>

## Principles

<!-- vnext-upgrade:principles-top-start -->

**Worked warm-up example.** Compare $l = \mathsf{tick}(\mathsf{done}\,7)$ against $r = \mathsf{diverge}$. At budget $n = 0$, no $k < 0$ exists. Even at budget $n = 1$, only $k = 0$ is tested; because $l$ requires one `tick` step before returning, it has no zero-step return and `Approx 1 l r` still holds! Raising the budget to $n = 2$ admits $k = 1 < 2$, exposing `Returns l 1 7` with no matching return from `diverge` and refuting `Approx 2 l r` (`atOne`).

:::annotated-formula Asymmetric Step-Indexed Approximation and All-Index Limit Equivalence (`Approx`, `allIndices`)
$$
\mathrm{Approx}\,n\,l\,r \;:=\; \forall k\,v,\; \overbrace{k < n}^{\text{(1) Left step budget}} \to \mathrm{Returns}\,l\,k\,v \to \underbrace{\exists j,\; \mathrm{Returns}\,r\,j\,v}_{\text{(2) Unbounded right steps } j} \qquad (\forall n,\; \mathrm{Approx}\,n\,l\,r) \;\Longleftrightarrow\; (\forall k\,v,\; \mathrm{Returns}\,l\,k\,v \to \exists j,\; \mathrm{Returns}\,r\,j\,v)
$$
1. **Asymmetric step bound (① vs ②)**: Bound $k < n$ constrains only the observed left computation $l$, while right step count $j$ is existentially unconstrained so slower or faster value-preserving translations remain related.
2. **Downward closure & step congruence (`down`, `tickBoth`)**: $m \le n$ chains $k < m \le n$ to give `Approx n l r → Approx m l r`, and wrapping both sides in `tick` strips one step from $k'+1 < n+1$ and lifts right witness $j$ to $j+1$.
3. **All-index limit (`allIndices`)**: If `Approx n l r` holds for every $n$, instantiating $n := k + 1$ ($k < k + 1$) witnesses right termination for any $k$-step left return.
:::

:::diagram tb-1-kripke-step-index
Two-dimensional Kripke step-indexed logical relation: world weakening preserves relatedness horizontally across future heap extensions $W \sqsubseteq W'$, while consuming an execution step (`tick` or recursive unfold) lowers the observation budget vertically from $n$ to $n-1$ (`down`, `tickBoth`) to break circularity.
:::

<!-- vnext-upgrade:principles-top-end -->

<a id="왜-구문-크기-논리적-관계는-재귀-타입과-고차-힙에서-순환에-빠지는가"></a>

### Why Type-Size Logical Relations Hit Circularity on Recursive Types and Higher-Order Store

The logical relations of [M4-2](m4-2.md) and [M4-3](m4-3.md) terminated cleanly for one structural reason: interpreting $A \to B$ and $A \times B$ recursed exclusively on strictly smaller subformulas $A$ and $B$. Adding **general recursive types** and **higher-order mutable references** breaks well-foundedness along two fronts at once.

First, unfolding a recursive type such as $\mu X.(X \to \mathsf{Nat})$ to relate two folded values $\mathsf{fold}\,f$ and $\mathsf{fold}\,f'$ produces $(\mu X.(X \to \mathsf{Nat})) \to \mathsf{Nat}$, whose syntax is **strictly larger** than the type we started with. Worse, because $X$ occurs to the left of the arrow (a negative, contravariant position), the relation appears negated inside the premise of an implication, ruling out a plain monotone fixed point via [M6-2](m6-2.md). Second, once heap cells can store closures `ref (Unit → Nat)`—enabling Landin's knot `let r = ref (λ(). 0) in r := (λ(). !r ()); !r ()`—a Kripke world $W$ must map location pairs to value relations, while arrow-type value relations quantify over *all future worlds* $W' \sqsupseteq W$. Formulated naively in set theory, $\mathrm{World}$ must embed powerset-sized relations over $\mathrm{World}$ itself, triggering a Russell-style cardinality paradox where no such set of worlds exists!

**Step-indexing** cuts both circularities with a single operational observation: **unfolding a recursive value (`unfold`) or dereferencing a heap cell (`!r`) always consumes at least one execution step**. Consequently, a value or world relation at observation budget $n + 1$ need only consult cell and unfolded-type relations at the **strictly smaller budget $n$**, restoring well-foundedness over the lexicographic measure $(n \in \mathbb{N},\; \text{type size})$.

<a id="문맥-근사와-재귀-타입의-단계-인덱싱"></a>

### Contextual Approximation and Step-Indexing for Recursive Types

Consider contextual approximation of two closed computations $e,e'$. For any suitably typed closing observation context $C$, if $C[e]$ terminates with observable value $v$, then $C[e']$ allows the same observation. If the only observation at the result type is termination, compare termination alone. A logical relation gives conditions for when values are related at each type constructor, avoiding direct enumeration of all contexts. Integers are compared for equality. Pairs are related componentwise. Functions are tested on related inputs for related outputs. Separate computation and value relations connect evaluation of a function body to properties of its returned value.

A value of recursive type $\mu X.T$ typically has the form $\mathsf{fold}\,v$, and its contents are accessed by elimination rule $\mathsf{unfold}(\mathsf{fold}\,v)\to v$. Relating two folded values through their contents introduces the unfolded type $T[\mu X.T/X]$, whose syntax may be larger than the original type. In $\mu X.(X\to\mathsf{Nat})$, with $X$ to the left of a function arrow, the relation requires itself as an input relation. Since this occurrence is in the premise of an implication, a monotone fixed point is unavailable without further justification. Step-indexing reflects the execution rule that observing the contents consumes one step, allowing an appeal to the relation at a smaller index. One possible recursion order uses the index first and the remaining type structure second at a fixed index. For example, consider recursive type $\mu X.T$ with folding and unfolding. At index 0, relate all closed value pairs of that type. At index $n+1$, relate $\mathsf{fold}(v)$ and $\mathsf{fold}(v')$ if $v,v'$ is in the value relation of unfolded type $T[\mu X.T/X]$ at index $n$. The definition recurses well-foundedly because the index decreases even when the unfolded syntax grows. Set the cost of function application and the termination test boundary in the computation relation according to the language’s transition rules.

<a id="유한-관찰-관계"></a>

### Finite Observation Relations

Define the directional computation relation $E_n(l,r)$ as follows. If the left computation $l$ terminates within $k<n$ steps with value $v$, the right computation $r$ returns the same value after some finite number of steps $j$. The step bound applies only to the left execution being observed. An optimization can make the right side faster or slower. At general types, replace value equality with a value relation using the remaining observation budget. Here the values are natural numbers compared by equality, so computing the remaining budget for the value relation is unnecessary.

The relation is preserved when the index decreases. If $m\le n$, every observation satisfying $k<m$ also falls within $k<n$, so $E_n\Rightarrow E_m$. This is downward closure. Add one delay to both sides. If the left finishes at $k+1<n+1$, its inner computation finished at $k<n$. Use the inner $E_n$ to obtain a witness for the right’s termination and prepend one step. Thus $E_n(l,r)$ implies $E_{n+1}(\mathsf{tick}\,l,\mathsf{tick}\,r)$. Finally, if the relation holds for every $n$, then for a particular termination length $k$ choose $n=k+1$ to observe that termination. Conversely, if the right simulates all left terminations, the observations at each $n$ are a subset of those already simulated.

The fundamental theorem is an important step in connecting a logical relation to contextual approximation. Assign related closed values to an open term’s free variables. The theorem, proved by induction on the typing derivation, relates the two resulting closed terms. The variable case is the assumption of related substitutions. For a pair, apply the two induction hypotheses to the components. For a lambda, take an arbitrary smaller observation budget or extended world and add related arguments to the substitutions for the body’s induction hypothesis. In call-by-value application, count the steps required to evaluate the function and argument terms first. The two induction hypotheses for the computation relation supply the matching evaluations on the right and related result values. Subtract the steps already used on the left and use downward closure to align the two value relations at the same index. Then pass the two argument values into the function value relation. Compatibility with observation contexts and adequacy at closed observations yield contextual approximation. Completeness for contextual approximation requires a separate theorem.

<a id="kripke-세계와-상태"></a>

### Kripke Worlds and State

In a language with state, a world $W$ records a relational interpretation of existing memory cells. In a minimal example, one entry says that left address 2 corresponds to right address 7 and that their cells contain equal natural numbers. A pair of heaps satisfies $W$ when the values at every registered location pair meet the specified relation. An allocation on each side may give different addresses, and the pair can be added to $W'$. Retain the interpretations of previously paired addresses. To support world extension, the function relation tests arguments in the current world and in every possible extension $W'\succeq W$. A function related earlier may be called later after other code allocates a cell.

If cells can store functions or references, the value relation recorded in the world depends on the world, and the value relation in turn consults the world. To construct the definitions, have the cell interpretation refer only to value relations at smaller indices, avoiding a same-index recursive call. A read consumes a step, so a proof that the read rule is sound can use the cell relation already defined at the smaller index. Models in which the state protocol itself changes require more refined world transitions than adding address pairs. The proof still turns on which information is preserved and which calls decrease the index. Given world weakening and downward closure in the index, derive $V_n^W(v,v')\Rightarrow V_m^{W'}(v,v')$ from $W\preceq W'$ and $m\le n$. First extend only the world to $W'$, then apply downward closure. To use heaps at the extended world, separately prove the value relations for its new cells.

World weakening can be checked directly in a small model that records only address correspondences. Natural-number values are related by equality, independent of world extension. References are related by membership of their pair in the correspondence table. Retrieve the entry in $W$ and use $W\subseteq W'$ to find the same entry in $W'$. The function relation tests related inputs at every future world $U\succeq W$. Any $U$ to be checked from $W'$ satisfies $U\succeq W$ by transitivity, so the earlier function relation applies. This weakening is independent of the index-decrease lemma and extends the world at the same observation budget.

<a id="값과-계산의-인덱스를-분리해-읽기"></a>

### Distinguishing Value and Computation Indices

A term $v$ that already contains a value exposes that value in zero steps. The integer value relation $V_n$ compares the two numbers for equality at every index. At computation index 0, the left-hand termination test $k<0$ is impossible, so any two computations are related. Thus $E_0(3,4)$ may hold while value relation $V_0(3,4)$ fails. At $E_1(3,4)$ the test considers $k=0$ and rejects the pair. In recursive definitions of value relations, the obligations at zero are chosen for each type. In the computation relation the step boundary comes from the number in the execution judgment.

Sequential composition in a context must pass the remaining observation budget to later computations. For instance, in the left execution of $p\mathbin{\gg=}f$, suppose $p$ produces $a$ in $i$ steps and the following $f(a)$ produces a result in $j$ steps. Assume the transition from one to the other is free, so the total cost is $i+j$. If $i+j<n$, first use $i<n$ to apply the computation relation for $p$. This gives the result $a'$ from the first right computation and the output value relation $V_{n-i}(a,a')$. Apply the assumption that related inputs yield related continuations at this remaining index to get $E_{n-i}(f(a),g(a'))$. Now $j<n-i$ yields a termination witness for the right continuation. Concatenating the first right execution and the continuation gives termination of the whole right execution. If the language charges one step for bind itself, adjust to $n-i-1$ and check the second inequality again. The derivation makes the index decrease follow directly from execution costs in the semantics.

<!-- vnext-upgrade:principles-bottom-start -->

| Axis | Type-Directed Logical Relations (M4-2: STLC / System F) | Kripke × Step-Indexed Logical Relations (TB-1: $\mu X.T$ & Store) |
| --- | --- | --- |
| Well-founded recursion measure | **Syntactic type size** ($A, B$ strictly smaller than $A \to B$) | **Lexicographic $(n \in \mathbb{N},\; \text{type size})$** using decreasing observation steps |
| Contravariant $\mu X.(X \to \mathsf{Nat})$ | Unfolded type grows and $X$ sits negatively, blocking monotone fixpoints | Unfolding spends 1 step, reducing $\mathcal{V}_{n+1}$ to already-defined $\mathcal{V}_n$ |
| Higher-order mutable references | Pure closed terms only; cannot track fresh heap allocations | Kripke world extension $W \sqsubseteq W'$ with $\forall W' \sqsupseteq W$ on arrow types |
| Transitivity behavior | Direct transitivity without step indices | Fails at fixed budget `Approx 1`; recovered in the limit `∀ n, Approx n` |

<!-- vnext-upgrade:principles-bottom-end -->

<a id="작은-손계산과-유도"></a>

## Small Hand Calculations and Derivations

<a id="은닉-부호-반전-카운터-쌍의-kripke-단계-인덱스-증명-추적"></a>

### Step-by-Step Kripke Step-Indexed Proof Trace on Opposite-Sign Hidden Counters

Trace how Kripke worlds and step budgets prove contextual equivalence between two four-line higher-order counters whose hidden internal states move in opposite directions over integers (the left counter increments by $+1$, while the right counter decrements by $-1$ and negates on readout):

```text
-- Left counter e₁ : Unit → Int            ||  Right counter e₂ : Unit → Int
let c₁ = ref 0 in                         ||  let c₂ = ref 0 in
λ(). (c₁ := !c₁ + 1;                      ||  λ(). (c₂ := !c₂ - 1;
      !c₁)                                ||        -(!c₂))
```

1. **Allocation and private relational invariant ($W_0 \sqsubseteq W_1$)**: Starting from empty world $W_0 = \varnothing$ and empty heaps, evaluating `ref 0` on both sides allocates fresh private locations $\ell_1, \ell_2$ with heaps $(h_1, h_2) = (\{\ell_1 \mapsto 0\}, \{\ell_2 \mapsto 0\})$. Instead of requiring equal cell contents, extend $W_0$ to $W_1$ by registering the **opposite-sign invariant** $(\ell_1, \ell_2, R_{\mathrm{cnt}})$ where $R_{\mathrm{cnt}}(v_1, v_2) \iff (v_1 \in \mathbb{Z} \land v_2 \in \mathbb{Z} \land v_1 = -v_2)$. Because $0 = -0$, $(h_1, h_2) \models W_1$ holds at birth, and because $\ell_1, \ell_2$ never escape the returned closures, no external context can mutate them directly.
2. **Invocation in an arbitrary future world $W' \sqsupseteq W_1$ at budget $n$**: Suppose the surrounding context allocates arbitrarily many cells of its own—advancing to $W' \sqsupseteq W_1$ with $(h'_1, h'_2) \models_n W'$—and invokes both closures on `()`. Monotonicity $W_1 \sqsubseteq W'$ preserves $(\ell_1, \ell_2, R_{\mathrm{cnt}}) \in W'$, guaranteeing some $m \in \mathbb{Z}$ with $h'_1(\ell_1) = m$ and $h'_2(\ell_2) = -m$.
3. **Consuming step budget and re-establishing $W'$**:
   - Dereferencing `!c₁` and `!c₂` spends an execution step (lowering the remaining budget) and yields $m$ on the left and $-m$ on the right, so the arithmetic updates compute $m + 1$ and $-m - 1 = -(m + 1)$.
   - Writing `c₁ := m + 1` and `c₂ := -(m + 1)` produces heaps $(h''_1, h''_2)$ satisfying $(m + 1) = -(-(m + 1))$ at $(\ell_1, \ell_2)$ while leaving every other entry of $W'$ untouched, re-establishing $(h''_1, h''_2) \models W'$!
   - The final readout returns $m + 1$ on the left and $-(-(m + 1)) = m + 1$ on the right—identical observable integers in $\mathcal{V}_{\mathsf{Int}}$, across arbitrarily many calls.

Take $l=\mathsf{tick}(\mathsf{done}\,7)$ and $r=\mathsf{diverge}$. At $E_0$ no natural number satisfies $k<0$, so the relation holds. At $E_1$ only $k=0$ is observable. The left needs to apply the delay rule once, so it cannot terminate in zero steps and the relation still holds. At $E_2$ the budget includes $k=1$. Use `done` for zero-step termination and wrap it in the `tick` rule to finish on the left with value 7 in one step. Right computation `diverge` has no termination constructor, so there is no witness $j$. The relation fails at this index. If the right were $\mathsf{tick}(\mathsf{tick}(\mathsf{done}\,7))$, choose $j=2$ as the right-hand witness for the left’s only terminating observation.

Extend a world by hand. The two heaps initially have correspondence $(2,7)$ and store 10 at both locations. Each of the two functions reads its reference argument once, adds 1, and returns. Before the call, the heaps allocate unused addresses 5 and 3, respectively, and store 4. Add correspondence $(5,3)$ to the world. The arguments are 5 and 3, related by the same world entry. After one read step each side obtains 4, and addition gives the same public value 5. Earlier, when the functions were created, the world contained no $(5,3)$ pair. Quantification over future worlds allows the functions to take references allocated later.

<a id="두-관찰에서-공통-지표-찾기"></a>

### Finding a Common Index for Two Observations

Check what happens to transitivity when the middle execution costs more than the given index allows. Take $l=\mathsf{done}\,7$, $m=\mathsf{tick}(\mathsf{done}\,7)$, and $r=\mathsf{diverge}$. In $E_1(l,m)$, the left is observed at zero steps and the right can supply a one-step termination witness. In $E_1(m,r)$, the middle computation takes one step to terminate and therefore fails the premise $k<1$. But $E_1(l,r)$ fails because the left returns in zero steps. This is a minimal example of why a directional relation at a fixed index need not be transitive.

Use a different argument for a relation that holds at every index. If $l$ takes $k$ steps to return, apply the first relation at $k+1$. This supplies a witness that $m$ returns at $j$ steps. Apply the second relation at $j+1$. The difference in step counts ceases to matter because the two indices can be chosen independently above the lengths of their respective observations. This argument also uses the fact that our value relation is equality of natural numbers. At higher-order types with indexed value relations, transitivity requires a separate lemma for carrying the relatedness of intermediate values into the next part of the proof.

<a id="재귀-펼침에서-한-단계-쓰기"></a>

### Spending One Step on Recursive Unfolding

In the closed program $F(2)$, suppose the body of $F$ returns 7 on input 0 and continues as $F(m)$ on positive input $m+1$. Use a small semantics that counts the condition test and arithmetic in one unfolding step. Then $F(2)\to F(1)\to F(0)\to7$, with cost 1 per transition. Compare this run with the right computation that immediately returns 7. At index 3 the left length 3 reaches the strict bound, so there is no terminating observation to compare yet. At index 4, $3<4$ requires a normal return value. Remove the first execution step of $F(2)$. At $F(1)$ two steps remain and the index drops to 3. At $F(0)$ one step remains and the index drops to 2. Finally the value state is 7 and the index is 1. Since $0<1$ at that point, check the right’s 7. Even when the same term recurs in the logical relation, the index after unfolding is strictly smaller.

Distinguish the folded value from the unfolded computation. For two folded values of recursive types at $n+1$, the rule can require their contents to be related at $n$. A caller must unfold the values to observe their contents. That consumes one step of the left computation’s budget, at which point the value relation for the contents suffices. Requiring the contents to relate at the original index would again create a recursive definition without a smaller argument. The example’s $F$ is a recursive function, while the folded value has a recursive type. In both cases, first identify the execution step that justifies the smaller observation.

<a id="반례와-가정"></a>

## Counterexamples and Assumptions

Consider putting the same time bound on both sides. If the left terminates in fewer than $n$ steps, require the right to terminate in fewer than $n$. At $n=1$, replacing zero-step `done 7` with a one-step delay breaks the relation even though the final value stays 7. In a model observing time, the difference is meaningful. In a model observing only termination and results, this bound excludes pairs solely because of time differences. Requiring the right to approximate the left separately accounts for termination in both directions. A diverging left computation satisfies the directional relation with any right computation, but the reverse direction fails when the right terminates.

If unfolding a recursive type preserves the index, a type such as $\mu X.X$ calls itself directly. Structural recursion cannot justify this call, and a negative occurrence in the type requires separate justification for any proposed least solution. Design the index decrease together with the cost of the observation rule. Similarly, if adding related cells to a world could arbitrarily delete earlier entries, arguments previously related might cease to be related. If the language frees and reuses addresses, reconsider the conditions for world extension.

<a id="세계-약화의-역과-별칭"></a>

### The Converse of World Weakening and Aliasing

In world $W=\{(2,7)\}$, left reference 5 and right reference 3 are unrelated. In $W'=W\cup\{(5,3)\}$ they are related. So the converse of world weakening for values fails. In contrast, if the extended heaps satisfy $W'$, the contents of the address pairs remaining in $W$ still meet their obligations, and the same heaps satisfy the smaller world. World weakening expands the possible related reference pairs, while heap satisfaction has more obligations in a larger world.

Drop the one-to-one correspondence requirement from a simple world and register pairs $(2,7),(2,8)$. If all three locations initially contain 0, each pair satisfies value equality. Now both programs write 1 through the first reference and read through the second. The left writes to address 2 and reads from address 2 again, returning 1. The right writes to 7 and reads 0 from the distinct address 8. The initial heap relation does not suffice to preserve all corresponding regions after the write. A language that compares calls with two aliased reference arguments must show either that worlds preserve the two sides’ aliasing structure or why program permissions make any difference unobservable.

A diverging computation and an erroneous stuck state may be indistinguishable by termination alone. A left state that continually steps to itself and a right state that can neither return nor step have no normal termination observations. Thus they are related in both directions by this chapter’s termination approximation. To obtain type safety from a semantic relation, add a safety condition excluding erroneous stuck states within the index budget, or make errors a separate observation. A larger index cannot reveal a failure outside the chosen observation set.

<!-- vnext-upgrade:scope-start -->

| Dropped Premise | Where the Proof Breaks | Concrete Counterexample |
| --- | --- | --- |
| Keep index $n$ unchanged when unfolding $\mu X.T$ to $T[\mu X.T/X]$ | Unfolded type is not structurally smaller, breaking well-foundedness | $\mu X.X$ and $\mu X.(X \to \mathsf{Nat})$ invoke themselves at the identical index $n$ |
| Impose the same upper bound $j < n$ on the right-hand computation | Excludes valid transformations that take more steps to produce the same value | At $n = 1$, zero-step `done 7` is no longer approximated by one-step `tick (done 7)` |
| Drop one-to-one aliasing preservation in Kripke address worlds | Writing through one pair silently mutates an aliased entry on only one side | Registering $(2,7)$ and $(2,8)$, writing `1` to the first ref and reading the second yields `1` vs `0` |

<!-- vnext-upgrade:scope-end -->

<a id="lean-검증"></a>

## Lean Verification

<!-- vnext-upgrade:lean-start -->

**Proof strategy.** Step-indexed proofs combine **strict-inequality chaining** with **inversion on `Returns` derivations**. Downward closure `down` composes `k < m` and `m ≤ n` via `Nat.lt_of_lt_of_le`. Step congruence `tickBoth` inverts `ret : Returns (.tick l) k v` via `cases ret` to expose `k = k' + 1` and `inner : Returns l k' v`, cancels `+ 1` from `k' + 1 < n + 1` using `Nat.lt_of_succ_lt_succ`, extracts right witness `⟨j, out⟩` from `h`, and returns `⟨j + 1, .tick out⟩`. Finally, the forward direction of `allIndices` instantiates `n := k + 1` with `Nat.lt_succ_self k`.

**Verified declarations (`PLDeep.TB1`)** · [`Delay`](../lean/PLDeep/TB1.lean#Delay) · [`Returns`](../lean/PLDeep/TB1.lean#Returns) · [`Approx`](../lean/PLDeep/TB1.lean#Approx) · [`down`](../lean/PLDeep/TB1.lean#down) · [`tickBoth`](../lean/PLDeep/TB1.lean#tickBoth) · [`allIndices`](../lean/PLDeep/TB1.lean#allIndices) · [`atOne`](../lean/PLDeep/TB1.lean#atOne)

<!-- vnext-upgrade:lean-end -->

In the [chapter module](../lean/PLDeep/TB1.lean), `Delay` consists of return values, delays, and a divergence marker with no termination proof. The step count of `Returns` is 0 at `done` and increases by one at `tick`. The following relation existentially quantifies the right termination index, which may differ from the left step count.

```lean
def Approx (n : Nat) (l r : Delay) : Prop :=
  ∀ k v, k < n → Returns l k v → ∃ j, Returns r j v
```

`down` composes inequalities to pass an observation at a smaller bound to the original assumption. `tickBoth` decomposes the left proof to reach the inner return witness and cancels a step from each side of the inequality. `atOne` checks the relation’s truth and falsity at two small indices. The following construction combines all indices. The module verifies the logic of step budgets, leaving full semantics of worlds and recursive types to the text.

```lean
theorem allIndices {l r : Delay} :
    (∀ n, Approx n l r) ↔ (∀ k v, Returns l k v → ∃ j, Returns r j v) :=
  ⟨fun h k v ret => h (k + 1) k v (Nat.lt_succ_self k) ret,
   fun h _ k v _ ret => h k v ret⟩
```

<a id="연습"></a>

## Exercises

<!-- vnext-upgrade:board-start -->

:::proof-exercise Board Proof Exercise · Step Congruence (`tickBoth`) and All-Index Limit Equivalence (`allIndices`)
From `Approx n l r := ∀ k v, k < n → Returns l k v → ∃ j, Returns r j v`, prove from scratch: (1) `Approx n l r → Approx (n + 1) (.tick l) (.tick r)` and (2) `(∀ n, Approx n l r) ↔ (∀ k v, Returns l k v → ∃ j, Returns r j v)`.

<details><summary>Hint</summary>

In (1), invert `Returns (.tick l) k v` to expose the sole matching rule `Returns.tick` with $k = k' + 1$; in (2) left-to-right, pick the specific budget $n$ as a function of $k$ that makes $k < n$ hold automatically.

</details>

<details><summary>Proof outline</summary>

1. (`tickBoth`) Introduce `h : Approx n l r`, `bound : k < n + 1`, and `ret : Returns (.tick l) k v`. Inverting `ret` leaves only `Returns.tick`, giving $k = k' + 1$ and `inner : Returns l k' v`.
2. Cancel `+ 1` from $k' + 1 < n + 1$ to obtain $k' < n$, apply `h k' v` to `inner` to get witness `⟨j, out⟩`, and wrap it as `⟨j + 1, .tick out⟩`.
3. (`allIndices` forward) Given $k, v$ and `ret : Returns l k v`, instantiate `h` at budget $n := k + 1$; since $k < k + 1$ (`Nat.lt_succ_self k`), `h (k + 1) k v` immediately yields `∃ j, Returns r j v`.
4. (`allIndices` reverse) Given $n, k, v$, `k < n`, and `ret`, ignore the budget inequality and apply `h k v ret` directly.

</details>
:::

<!-- vnext-upgrade:board-end -->

1. Explain why $E_0(l,r)$ holds for every pair of computations.

<details><summary>Solution</summary>

It requires $k<0$ of the left termination length. No natural number satisfies this, so the implication has a false premise.

</details>

2. Find the first index that distinguishes $\mathsf{done}\,7$ and $\mathsf{done}\,8$.

<details><summary>Solution</summary>

Index 0 has no observation. Index 1 includes zero-step termination, so the relation fails because the right has no witness matching the left’s 7.

</details>

3. Does a diverging computation always approximate a terminating computation?

<details><summary>Solution</summary>

Yes, in the direction defined here. The diverging left computation never terminates, so it imposes no observation requirement. In the reverse direction, the diverging computation cannot simulate the termination observation.

</details>

4. Must two newly allocated cells have the same address to enter a world?

<details><summary>Solution</summary>

If the address correspondence is stored separately, the address numbers can differ. The value relation of the new cells and possible collisions with prior allocations matter.

</details>

5. In Lean, prove that any pair is related at index 0 and that adding one delay to each side yields a related pair at index 1.

<details><summary>Solution</summary>

Close the first theorem by the impossibility of `k < 0`. Pass it to `tickBoth` for the second theorem. [Lean solution](../lean/PLDeep/Solutions/TB1.lean)

</details>

6. Prove $E_3(\mathsf{tick}(\mathsf{done}\,7),\mathsf{done}\,7)$ directly. At what other indices does the same reasoning work?

<details><summary>Solution</summary>

The left return derivation ends in `tick` with `done` underneath. Thus termination takes one step and returns 7. Choose $j=0$ and the return rule as the right-hand witness. This choice is independent of $n$. At $n=0,1$, the left termination premise is false, and at $n\ge2$ the same witness works. Thus it holds at every index.

</details>

[Additional workbook exercises for TB-1](../workbook/tb-1.md)

<a id="용어풀이"></a>

## Glossary

| Korean | English | Meaning |
| --- | --- | --- |
| 단계 인덱싱 | step-indexing | Define semantic relations using a decreasing finite number of observation steps. |
| 하향 닫힘 | downward closure | A relation at a larger observation budget also holds at smaller budgets. |
| 기본 정리 | fundamental theorem | A well-typed term satisfies the corresponding semantic relation. |
| Kripke 세계 | Kripke world | Assumptions about pairs of possible memory states and about extensions to future states. |
| 문맥 근사 | contextual approximation | Directional inclusion of one program’s observations in another’s in every allowed context. |

<a id="출처와-더-읽기"></a>

## Sources and Further Reading

- Andrew W. Appel and David McAllester, *An Indexed Model of Recursive Types for Foundational Proof-Carrying Code*, ACM TOPLAS, 2001. An indexed model of recursive types. [Open author copy](https://www.cs.princeton.edu/~appel/papers/indexed.pdf)
- Amal Ahmed, *Step-Indexed Syntactic Logical Relations for Recursive and Quantified Types*, ESOP, 2006. Syntactic relations and contextual equivalence for recursive and quantified types. [Author copy](https://people.mpi-sws.org/~dreyer/ats/papers/ahmed06.pdf)
- Derek Dreyer, Amal Ahmed, and Lars Birkedal, *Logical Step-Indexed Logical Relations*, *Logical Methods in Computer Science*, 2011. A logical formulation of step-indexing. [Open author copy](https://arxiv.org/abs/1103.0510)

<a id="학습-점검"></a>

### Check Your Understanding

- [ ] Distinguish the roles of indices and observations in the value relation and in contextual approximation.
- [ ] Step through two counter representations and compare their observations.
- [ ] Reconstruct Lean’s downward-closure proof in `down`.
- [ ] Find the index introduced in the source’s recursive relation to avoid circularity.
