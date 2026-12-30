<!-- source-sha256: 096324e0a8df86d36780dcf1c66b3338cfc37f9cbaf318b004f315aa5e7ea8fc -->
<a id="itrees와-상호작용-의미론"></a>

# ITrees and Interaction Semantics

<!-- vnext-upgrade:top-start -->

:::chapter-guide
*In this chapter.* Part III · TB Advanced Research Track (Chapter 4/6). Model open interactive computations via Interaction Trees (ITrees) and coalgebras `step : S → View S`, and prove finite-depth observation coherence (`prefixCoherent`) between `observe` and `truncate` together with layer-by-layer bisimulation.

*Prerequisites.* Induction on naturals and trees from [W02 The Many Forms of Induction](w02.md), plus effect semantics and observations from [M6-3 Monads and Effect Interpretation](m6-3.md) and [TB-2 Advanced Denotational Semantics and Effects](tb-2.md).

*Next.* Event handlers and weak bisimulation over ITrees provide a reusable semantic foundation for interactive verified compilers and system specifications.
:::

**Lean 4** · [`PLDeep.TB4`](../lean/PLDeep/TB4.html) ([`.lean`](../lean/PLDeep/TB4.lean) · 9 declarations · zero `sorry`) · [Solutions](../lean/PLDeep/Solutions/TB4.html) · [Workbook](../workbook/tb-4.md)

:::key-terms
| Term | Symbol | Core Meaning | Lean 4 Formalization |
| --- | --- | --- | --- |
| One-layer coalgebra | $\mathsf{step} : S \to \mathsf{View}(S)$ | Productively unfolds one observable layer (`ret`, `tau`, `read`, `write`) from state $s$ | `View`, `echo`, `spin` |
| Finite prefix tree | $\mathsf{observe}\,\mathsf{step}\,n\,s : \mathsf{Prefix}$ | Unfolds all response branches up to budget $n$, marking exhausted budget leaves with `.cut` | `Prefix`, `observe`, `echoPrefix` |
| Prefix coherence | $m \le n \Rightarrow \mathsf{truncate}_m(\mathsf{observe}_n(s)) = \mathsf{observe}_m(s)$ | Truncating a depth-$n$ observation back to $m \le n$ recovers the exact depth-$m$ prefix | `truncate`, `prefixCoherent` |
| Strong vs. weak bisimulation | $R(s,t) \Rightarrow \mathsf{View}(R)(\mathsf{step}(s), \mathsf{step}(t))$ | Strong bisimulation matches every layer; weak bisimulation erases finite `tau` delays | `spinDepth` (infinite `tau` divergence) |
:::

<!-- vnext-upgrade:top-end -->

<a id="이-장에서-할-일"></a>

## What You Will Do in This Chapter

A program whose next state depends on input that has yet to arrive is hard to explain as a function that returns a result. An interaction tree (ITree) represents returning, internal computation, and external requests as distinct tree nodes. An input event has a continuation tree for every possible response. We build a Lean model that unfolds a tree to finite depth and check that deepening an observation and then cutting it back recovers the original. Of the ten hours, spend two on trees and productivity, two on event handling, two on equivalence and counterexamples, three on Lean and exercises, and one comparing the observations with those of the [effect model](tb-2.md).

<a id="원리"></a>

## Principles

<!-- vnext-upgrade:principles-top-start -->

**Worked warm-up example.** Trace `echo` from state $0$, which reads a Boolean and transitions to state $1$ (`write 0`, then return) on `false` or state $2$ (`write 1`, then return) on `true`. At depth $1$, `observe` yields `.read .cut .cut`; at depth $2$, `.read (.write 0 .cut) (.write 1 .cut)`; at depth $3$, both `.cut` leaves become `.ret 0`. Applying `truncate 2` to the depth-$3$ tree turns those `.ret 0` leaves back into `.cut`, recovering the exact depth-$2$ observation.

:::annotated-formula Coherence of Finite Observation and Truncation (`prefixCoherent`)
$$
\forall m\,n : \mathbb{N},\; m \le n \;\Longrightarrow\; \forall s : S,\; \underbrace{\mathsf{truncate}\,m\,(\mathsf{observe}\,\mathsf{step}\,n\,s)}_{\text{unfold $n$ layers, then cut to $m$}} \;=\; \underbrace{\mathsf{observe}\,\mathsf{step}\,m\,s}_{\text{directly observe $m$ layers}}
$$
1. **Induction target and generalization (`induction m generalizing n s`)**: Induct on the smaller budget $m$ while generalizing both $n$ and $s$, so the IH applies at reduced budget $n'$ across successor states $t$, $k(\mathsf{false})$, and $k(\mathsf{true})$.
2. **Eliminating impossible budgets (`m + 1 ≤ 0`)**: In the `succ m'` step, $n = 0$ contradicts $m' + 1 \le 0$ (`omega`), forcing $n = n' + 1$ with $m' \le n'$.
3. **Branchwise preservation (`read k`)**: Because no environment has been fixed yet, `read k` applies `ih n' hn` independently to both `k false` and `k true`, preserving the full response-indexed tree.
:::

:::diagram tb-4-itree-interaction
Interaction Tree structure built from pure return `Ret`, internal step `Tau`, and response-branching external request `Vis e k`, alongside weak equivalence (`eutt`) compressing finite `Tau` delays while keeping `spin = Tau spin` distinct from `Ret`.
:::

<!-- vnext-upgrade:principles-top-end -->

<a id="한-겹의-관찰과-계속-계산"></a>

### Observing One Layer and Continuing

An interaction tree has three cases for what a computation exposes next. $\mathsf{Ret}(r)$ returns value $r$ and terminates. $\mathsf{Tau}(t)$ continues as $t$ after one internal step. $\mathsf{Vis}(e,k)$ requests event $e:E(X)$ with response type $X$ and chooses continuation $k(x)$ once answer $x:X$ arrives. $X$ differs by event. A read can receive a Boolean, for example, while a write may receive only a unit response. The continuation of such a write can thus be represented by one tree. If an external environment chooses the response, the denotation needs all possible branches. Two environments can make different choices while the computation itself has the same representation.

An ordinary inductive tree is well-founded, with no infinite descending branch. For example, attach, for each natural-number response $n$, a child that takes $n$ steps through $\mathsf{Tau}$ before returning. The root branches infinitely, but every branch is finite. Our prefixes are finite in depth and have at most two children per node, so they have finitely many nodes. An ITree is coinductive and can express infinite computation, yielding the next node with each observation. For example, $t=\mathsf{Tau}(t)$ is productive because each observation yields $\mathsf{Tau}$. $t=t$ alone does not specify what to observe. Productivity requires supplying the layers needed for any finite observation. As with a stream, a tree can provide the layer at each moment even if its internal execution continues forever. In a proof, check a single layer and maintain the same relation on the successor states, avoiding a wholesale unfolding of the infinite tree.

This chapter uses a function $\mathsf{step}:S\to\mathsf{View}(S)$ that produces one layer from state set $S$. Return needs no further state. An internal step or write stores one next state. A read stores a function from Boolean responses to next states. Viewing $\mathsf{View}$ as a functor on state sets, the pair of state set $S$ and structure map $\mathsf{step}:S\to\mathsf{View}(S)$ is a coalgebra. The state set may be infinite. If $\mathsf{step}$ is total, it always produces one layer when given a state. Choose observation depth with natural number $n$. When $n=0$, return `cut`. When $n+1$, observe the first layer and recursively obtain the depth-$n$ prefix of each continuation. `cut` represents an exhausted budget. It does not determine whether the actual computation returns, fails, or diverges.

Coherence says that cutting a deeper prefix back to $m$ layers gives exactly what observing $m$ layers from the start would give. Require $m\le n$. For $m=0$, both sides are `cut`. If $m=m'+1$, then $n=n'+1$ is required. A return layer has no children, so it remains unchanged. For an internal step or a write, apply the induction hypothesis to its one child. For a read, apply the induction hypothesis at $m'\le n'$ to both children, corresponding to false and true responses. Reattach the children to the same request node to obtain equality. Coherence expresses that increasing observation depth preserves what was already seen.

<a id="순차-합성과-처리"></a>

### Sequential Composition and Handling

Bind applies a continuation function to the value at a return leaf. At an internal step it preserves the layer and defers the bind to the continuation. At an event layer it emits the same request and, once a response arrives, binds the corresponding branch of the existing continuation. This form yields an observable layer before making a recursive call, preserving interaction. Events produced before a return leaf remain in order. In an internal loop that never returns, the continuation being bound never runs.

For each response type $X$, a handler interprets each concrete request in $E(X)$ as a computation $M X$ that produces a response of that type. To interpret the whole tree, send return to the pure injection of $M$. When the interpreted request yields $x$, use bind to continue with the interpretation of subtree $k(x)$. Interpreting infinite trees also requires specifying how the target model handles internal steps or loops. For example, the meaning of nonreturning $\mathsf{spin}$ cannot be determined by request interpretations alone. A read can be a state computation that returns and removes the head of an input queue, possibly triggering a separate input-waiting effect when the queue is empty. A write can append its value to an output log independently of the eventual result. The handler invokes the tree’s $k$ only after obtaining a read response, so different inputs yield different continuations. With several handling layers, distinguish requests the first layer eliminates from requests it passes on. A handler can also interpret a tree as another interaction tree with the same result type.

<a id="동치와-고차-효과"></a>

### Equivalence and Higher-Order Effects

Strong bisimulation observes matching layers of both trees: equal return values, matching internal steps, or matching requests with related continuations for each response. For example, $\mathsf{Tau}(\mathsf{Ret}(3))$ and $\mathsf{Ret}(3)$ fail because their first layers differ. If internal delays are meant to be externally invisible, weak bisimulation can erase finite differences in $\mathsf{Tau}$. Check how the relation handles infinite silent steps. A termination-sensitive equivalence must distinguish infinite silence from immediate return. The original ITree paper supplies more refined relations for reasoning about internal steps.

HITrees (Higher-Order Interaction Trees) address higher-order effects whose event data includes computations. For example, an exception-handling operation can take an entire computation and a branch to run on failure. This does not fit directly into a first-order interface that continues a computation only after a response. For higher-order effects, an argument to the effect contains another program to interpret, creating a recursive dependency between trees and events. HITrees use effect types adapted to higher-order input, along with defunctionalization to turn higher-order output into a first-order representation. Here, in `View`, reads return Booleans and writes take natural numbers, so the finite prefix model checks only these first-order requests.

<a id="모든-깊이의-관찰과-강한-쌍시뮬레이션"></a>

### Observations at Every Depth and Strong Bisimulation

Restrict attention to this chapter’s total state model and connect strong bisimulation to prefix computation. A relation $R(s,t)$ preserves one observation layer if related states match on returns and return values, internal steps, reads, or writes and written values. Returns have no further obligations. For internal steps and writes, the pair of successor states must again satisfy $R$. For reads, at every Boolean response $b$ the $k(b),l(b)$ of the two continuation functions $k,l$ must satisfy $R$. The two trees can use different state spaces as long as they share an observation signature.

Assume $R(s,t)$ and induct on depth $n$. At $n=0$ both sides are cutoff markers. At $n+1$, for a return node the return value agreement already gives prefix equality. For an internal step, apply the induction hypothesis to the successor states and wrap the result in the same step constructor. At a write, use both equality of written values and equality of the successor prefixes. At a read, use the premises that the relation continues at false and at true. Apply induction to each premise and place the results in their respective arguments of the read constructor. Thus related states have identical finite prefixes at every depth.

Conversely, define $R(s,t)$ itself as equality of the two observations for every $n$. Equality at depth 1 identifies each side’s constructor and, in the return and write cases, equates their numerical values. For a constructor with successor states choose any $n$ and strip that constructor from equality at depth $n+1$. For an internal step or write, this gives equality of the sole child prefixes. For a read, extract an equality for each of the false and true branches. Each equality holds for every $n$, so the corresponding successor pair satisfies $R$. This relation therefore meets the one-layer preservation condition of strong bisimulation. The argument does not carry over directly to observations that erase internal nodes, since those observations cannot recover whether the next internal steps match.

<!-- vnext-upgrade:principles-bottom-start -->

| Axis | Denotational Result/Log Function (TB-2) | Interaction Tree & Coalgebraic Prefix (TB-4) |
| --- | --- | --- |
| External inputs | Fixes inputs up front or records output logs only | Retains every environment response branch simultaneously via `read (Bool → S)` |
| Internal steps & divergence | Nonterminating loops typically collapse into a single $\bot$ | Productively exposes `tau` layers one by one, separating finite delay from `spin` |
| When effects are interpreted | Concrete monad (state, error, log) is baked into the denotation | Leaves events uninterpreted inside the tree so handlers can be swapped and layered later |
| Equivalence criterion | Equality of final `(trace, outcome)` pairs | Agreement at all finite prefixes (strong bisimulation) or up to finite `tau` (weak) |

<!-- vnext-upgrade:principles-bottom-end -->

<a id="작은-손계산과-유도"></a>

## Small Hand Calculations and Derivations

Consider an echo program. At state 0 it requests a read, going to state 1 on false and state 2 on true. State 1 writes marker 0 and goes to state 3. State 2 writes marker 1 and goes to state 3. State 3 returns 0. The depth-0 observation is `cut`. At depth 1 the two read branches are `cut`. At depth 2 the branches contain write 0 and write 1, respectively, with child `cut`. At depth 3 both writes have child `ret 0`. The public trace of a run where the environment answers true consists of a read with response true and a write of marker 1. The prefix keeps both execution branches before any environment is chosen.

Cut the depth-3 result to depth 2. Keep the first read and limit both children to depth 1. After keeping the write in each child, the remaining depth is zero, so replace the return with `cut`. This yields a read and two writes, exactly as direct observation at depth 2 does. In contrast, observing `spin`, which has only internal steps, to depth 3 gives $\mathsf{Tau}(\mathsf{Tau}(\mathsf{Tau}(\mathsf{cut})))$. Although `spin` and `echo` have the same representation at depth 0, they differ at depth 1. The first layer of `spin` is an internal step, and that of `echo` is a read.

Construct two trees that write the Boolean they read. In the first, insert one internal step just after reading. In the second, insert it just after writing. Both trees make the same read request. For either response, skipping the lagging tree’s internal step matches equal writes. Then skip the other tree’s remaining internal step to obtain the same return value on both sides. Finite internal delays can therefore leave both written values and their order unchanged. Strong prefixes still distinguish whether a step or a write lies directly below the read. A weak observation must specify which nodes it hides.

<a id="환경을-정한-뒤-실제로-따라가는-가지"></a>

### Choosing the Environment and Following One Branch

Let the initial input queue contain false followed by true, and let the output log start empty. The handler removes the head element on a read and appends the requested value on a write. At the echo’s state 0, the first read yields false, leading to state 1. The queue now contains only true. State 1 writes 0, yielding log $[0]$ and leaving the queue alone. State 3 then returns 0. The final observation consists of return value $0$, remaining queue $[\mathsf{true}]$, and log $[0]$.

Running the same state tree with an empty queue depends on the read handler’s contract. If the handler waits for input, the original tree’s continuation function is never called until input arrives. The original depth-3 prefix contains return nodes, but the composed execution has received no response with which to reach one. A handler supplying default true on empty instead writes 1 from state 2 and then returns. The initial tree and observation depth are identical, yet the handling results differ. Computing the tree prefix exposes the branch structure. Running the handler chooses a branch under a given environment.

Compressing finite observations with a trace extractor makes the distinction explicit. Suppose in a handler that supplies true, the read consumes an input and the composition leaves only the selected branch’s log externally, removing the read event. The false branch is never selected and has no effect on the trace. So two trees writing 1 on true can differ on false without this handler distinguishing them. The strong prefix relation observes both read responses, however, and if the first write in the false branch differs, a counterexample appears at depth 2.

<a id="반례와-가정"></a>

## Counterexamples and Assumptions

Equality of one prefix is weaker than equality of all observations of an infinite tree. A tree taking $n$ internal steps and then returning 0 and one taking as many steps but returning 1 agree for $n$ layers. One more layer distinguishes the return observations. Comparing two trees only along one response path also permits a counterexample from an environment that gives a different response. Matching outputs on true does not relate the whole trees if one terminates immediately after false and the other makes another read.

Suppose a function erases $\mathsf{Tau}$ by recursing past every consecutive internal step before yielding the next layer. On `spin` it can never return a next observation. Spending one unit of a finite budget per internal step guarantees production of a result, but the presence of `cut` does not rule out a later external event. When comparing two computations that write after different internal delays, specify the conditions separately for strong prefixes at a fixed depth and for observations that abstract from internal steps.

<a id="절단-순서와-정보-손실"></a>

### Truncation Order and Information Loss

A return in a depth-1 observation means the return rule has already been reached. Two cutoff markers under a read at the same depth mean the successors remain unknown. Imagine implementing cutoff as return value 0. At depth 0 every tree would appear to return 0. Observing a single internal step at depth 1 would also insert a return 0 under it, mistaking infinite internal repetition for termination after one step. Distinguishing evidence of a return from exhaustion of the budget makes information preservation under increasing depth possible.

For another counterexample, take a tree that writes 0 on false and 1 on true, and another with the outputs reversed. Their possible write values form the same set $\{0,1\}$ and their read requests have the same type. The response-to-output mapping differs. An environment answering false already distinguishes output 0 from output 1. Treating the read continuations as a set and forgetting response labels loses this distinction. The bisimulation premise that compares each branch preserves it.

<!-- vnext-upgrade:scope-start -->

| Dropped Premise | Where the Proof Breaks | Concrete Counterexample |
| --- | --- | --- |
| Conflate budget marker **`.cut` with `.ret 0`** | Cannot distinguish genuine termination from exhausted budget, breaking `prefixCoherent` | At depth $0$, `spin` appears to return $0$, equating an infinite silent loop with halting |
| Collapse `read` continuation $k : \mathsf{Bool} \to S$ into an **unordered set** | Loses the mapping from environment answers to continuation branches | Writing $0$ on `false` / $1$ on `true` becomes indistinguishable from writing $1$ on `false` / $0$ on `true` |
| Erase **`tau` greedily by unbounded recursion** without spending budget | Coalgebra productivity no longer guarantees termination of one observation step | Applying the eraser to `spin` diverges forever while chasing an external event that never arrives |

<!-- vnext-upgrade:scope-end -->

<a id="lean-검증"></a>

## Lean Verification

<!-- vnext-upgrade:lean-start -->

**Proof strategy.** The classic pitfall in `prefixCoherent` is inducting on the larger depth `n` or fixing state `s` up front. Because truncation is driven by the smaller budget `m`, and stepping one layer simultaneously decrements `n` and moves `s` to `t`, `k false`, or `k true`, always start with `induction m generalizing n s`. Splitting `n` into `zero` and `succ n` discharges the impossible `m + 1 ≤ 0` branch via `omega`, after which `cases hs : step s` and `simp [observe, hs, truncate, ih n hn]` close all four layer constructors uniformly.

**Verified declarations (`PLDeep.TB4`)** · [`View`](../lean/PLDeep/TB4.lean#View) · [`Prefix`](../lean/PLDeep/TB4.lean#Prefix) · [`observe`](../lean/PLDeep/TB4.lean#observe) · [`truncate`](../lean/PLDeep/TB4.lean#truncate) · [`prefixCoherent`](../lean/PLDeep/TB4.lean#prefixCoherent) · [`echo`](../lean/PLDeep/TB4.lean#echo) · [`echoPrefix`](../lean/PLDeep/TB4.lean#echoPrefix) · [`spin`](../lean/PLDeep/TB4.lean#spin) · [`spinDepth`](../lean/PLDeep/TB4.lean#spinDepth)

<!-- vnext-upgrade:lean-end -->

In the [chapter module](../lean/PLDeep/TB4.lean), `View S` is a single layer specifying successors, and `Prefix` is a finite tree storing all branches. The following function always recurses at natural-number depth `n` even when the state changes, giving a clear termination argument.

```lean
def observe (step : S → View S) : Nat → S → Prefix
  | 0, _ => .cut
  | n + 1, s =>
    match step s with
    | .ret v => .ret v
    | .tau t => .tau (observe step n t)
    | .read k => .read (observe step n (k false)) (observe step n (k true))
    | .write v t => .write v (observe step n t)
```

`prefixCoherent` inducts on the smaller observation budget $m$ while generalizing the original budget $n$ and current state $s$. This lets it apply the induction hypothesis to $k(\mathsf{false})$ and $k(\mathsf{true})$ separately in the read case, even if both lead to the same state. When $n=0$ and $m$ is positive, the inequality gives a contradiction. `echoPrefix` computes that at depth 2 the read branches are write 0 and write 1 with cutoff children. The equality `spinDepth` shows that incrementing the observation budget adds one layer of internal step outside the old prefix. It starts from the same unit state, and with an original budget of 0 the result is a cutoff wrapped in one internal step. The module formalizes finite prefixes, leaving infinite coinductive data and weak bisimulation to the discussion.

```lean
theorem echoPrefix :
    observe echo 2 0 = .read (.write 0 .cut) (.write 1 .cut) := rfl
```

<a id="연습"></a>

## Exercises

<!-- vnext-upgrade:board-start -->

:::proof-exercise Board Proof Exercise · Prefix Truncation Coherence Across Response-Branching Read Nodes
Given a coalgebra $\mathsf{step} : S \to \mathsf{View}(S)$ with $\mathsf{step}(s) = \mathsf{read}(k)$, use the induction hypothesis $\forall n'\,s',\; m' \le n' \to \mathsf{truncate}\,m'\,(\mathsf{observe}\,\mathsf{step}\,n'\,s') = \mathsf{observe}\,\mathsf{step}\,m'\,s'$ to prove $\mathsf{truncate}\,(m'+1)\,(\mathsf{observe}\,\mathsf{step}\,(n'+1)\,s) = \mathsf{observe}\,\mathsf{step}\,(m'+1)\,s$ from $m'+1 \le n'+1$.

<details><summary>Hint</summary>

Unfold `observe step (n'+1) s` one layer to expose `.read`, push `truncate (m'+1)` into both response subtrees, and note the two distinct state instantiations of $s'$ in the IH.

</details>

<details><summary>Proof outline</summary>

1. Extract $m' \le n'$ from $m'+1 \le n'+1$.
2. Since $\mathsf{step}(s)=\mathsf{read}(k)$, unfolding `observe` gives $\mathsf{Prefix.read}(\mathsf{observe}\,\mathsf{step}\,n'\,(k\,\mathsf{false}))\,(\mathsf{observe}\,\mathsf{step}\,n'\,(k\,\mathsf{true}))$.
3. Unfold `truncate (m'+1)` to apply `truncate m'` to both children, then instantiate the universally quantified IH at $s' := k(\mathsf{false})$ and $s' := k(\mathsf{true})$ to match $\mathsf{observe}\,\mathsf{step}\,(m'+1)\,s$ (`prefixCoherent`).

</details>
:::

<!-- vnext-upgrade:board-end -->

1. Draw the depth-1 prefix of `echo`.

<details><summary>Solution</summary>

One read layer is visible. The remaining depth when visiting either response state is zero, so both subtrees are `cut`.

</details>

2. Explain why the depth-$n$ prefix of `spin` has no return nodes.

<details><summary>Solution</summary>

At depth 0 there is only `cut`. Increasing depth by one adds just `tau` outside the old prefix with the same next state. By induction there are no return nodes.

</details>

3. Two trees begin with the same read event but differ in the output of the false branch. If the first layer of each branch is a write, at what depth can the trees first be distinguished?

<details><summary>Solution</summary>

At depth 1 both show a read with two `cut` children. Depth 2 exposes the different write values on the false branch.

</details>

4. What observations are preserved when skipping $\mathsf{Tau}$ in a tree that returns after an internal step?

<details><summary>Solution</summary>

If finite internal delays are hidden, the return value and external events are unchanged. Whether a definition may delete infinitely many internal steps in a computation needs separate consideration.

</details>

5. In Lean, prove the result of cutting the depth-3 observation of `echo` back to depth 2.

<details><summary>Solution</summary>

Supply $2\le3$ to `prefixCoherent`, then calculate the result using `echoPrefix`. [Lean solution](../lean/PLDeep/Solutions/TB4.lean)

</details>

6. Explain how to propose a correspondence between two echo implementations with different state numbers. Assume identical read responses and written values in the two implementations.

<details><summary>Solution</summary>

Pair the initial read states. Pair the two write states after false, and the two write states after true. Pair the return states as well. The read pair goes to its registered write pair for each response. The write pairs match on values and then go to the return pair. Equal return values close the one-layer preservation condition. Induction on depth gives identical prefixes for all pairs, independent of the state numbers.

</details>

[Additional workbook exercises for TB-4](../workbook/tb-4.md)

<a id="용어풀이"></a>

## Glossary

| Korean | English | Meaning |
| --- | --- | --- |
| 상호작용 트리 | interaction tree | A computation representation with returns, internal steps, and external events with response-indexed continuations. |
| 생산성 | productivity | Ability to provide each requested layer of any finite observation. |
| 접두사 | prefix | A finite tree observed only to a specified depth. |
| 처리기 | handler | A family of functions interpreting each event by a computation of the corresponding response type. |
| 약한 쌍시뮬레이션 | weak bisimulation | A relation matching observations while abstracting from internal delays. |

<a id="출처와-더-읽기"></a>

## Sources and Further Reading

- Li-yao Xia et al., *Interaction Trees: Representing Recursive and Impure Programs in Coq*, POPL, 2020. Tree definitions, equivalence, and event interpretation. [POPL author copy](https://arxiv.org/abs/1906.00046)
- Amir Mohammad Fadaei Ayyam and Michael Sammler, *HITrees: Higher-Order Interaction Trees*, arXiv preprint, 2025. Higher-order effects and defunctionalization. [Open paper](https://arxiv.org/abs/2510.14558)

<a id="학습-점검"></a>

### Check Your Understanding

- [ ] Distinguish return, internal step, and events awaiting responses in an interaction tree.
- [ ] Observe one more layer of an event with two responses and write down both branches.
- [ ] Use Lean’s `prefixCoherent` to explain why the truncated observation agrees with the shallower prefix.
- [ ] In the original interaction-tree paper, find the role of an equivalence that ignores internal steps.
