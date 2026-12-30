<!-- source-sha256: d54fbc3f71686b6ad07d84ba9562d77a8aeebb53f35d80003e88e943f685c104 -->
<a id="합성적-의미론과-시뮬레이션"></a>

# Compositional Semantics and Simulation

<!-- vnext-upgrade:top-start -->

:::chapter-guide
*In this chapter.* Part III · TB Advanced Research Track (Chapter 3/6). Formalize state correspondence alongside forward and backward simulation, establish anti-stuttering well-founded measures and pass composition, and prove a small-step forward simulation from a work-list expression machine to a stack machine.

*Prerequisites.* Rule induction on paths and well-founded measures from [W02 The Many Forms of Induction](w02.md), plus transition closures from [M2-3 Small-Step and Big-Step Semantics](m2-3.md).

*Next.* The expression syntax, stack machine, and `Star` closure developed here directly feed the symbolic validator in [TB-5 Verified Compilation and Translation Validation](tb-5.md) and the full verified compiler in [TB-6 Research Project: A Small Verified Compiler](tb-6.md).
:::

**Lean 4** · [`PLDeep.TB3`](../lean/PLDeep/TB3.html) ([`.lean`](../lean/PLDeep/TB3.lean) · 20 declarations · zero `sorry`) · [Solutions](../lean/PLDeep/Solutions/TB3.html) · [Workbook](../workbook/tb-3.md)

:::key-terms
| Term | Symbol | Core Meaning | Lean 4 Formalization |
| --- | --- | --- | --- |
| Forward simulation | $R(s,t) \land s \to_S s' \Rightarrow \exists t',\; t \to_T^* t' \land R(s',t')$ | Local diagram transporting one source step to a zero-or-more-step target path preserving $R$ | `translate`, `forward`, `forwardRun` |
| Backward simulation | $R(s,t) \land t \to_T t' \Rightarrow \exists s',\; s \to_S^* s' \land R(s',t')$ | Accounts for every target step via a matching source path, constraining target nondeterminism | Recoverable from forward + target determinism |
| Stuttering & rank measure | $t = t' \Rightarrow \mathrm{rank}(s') < \mathrm{rank}(s)$ | Well-founded measure preventing infinite runs of zero-step target matches during decomposition | `workSize`, `rank`, `rankDrops` |
| Reflexive-transitive closure | $a \to^* b$ | Zero-or-more-step path built from `nil` and `cons`, concatenated via `Star.trans` | `Star`, `Star.trans`, `compiledTrace` |
:::

<!-- vnext-upgrade:top-end -->

<a id="이-장에서-할-일"></a>

## What You Will Do in This Chapter

Even when a compiler’s two languages compute the same values, their intermediate states and step counts differ. The target stack machine may execute no instructions while the source decomposes an expression, and a single complex source step may compile to several target instructions. This chapter distinguishes state correspondence from forward and backward simulation and proves a translation from expressions to a stack machine at the small-step level. Of the ten hours, spend two defining behaviors and simulations, two calculating step correspondences, two on divergence and separate compilation, three on Lean and exercises, and one reviewing initial and final conditions.

<a id="원리"></a>

## Principles

<!-- vnext-upgrade:principles-top-start -->

**Worked warm-up example.** Run $x-(4-1)$ under $\rho(x)=9$ on initial stack $[22]$. Before and after the source decomposes the outer difference into $[\mathsf{eval}(x),\mathsf{eval}(4-1),\mathsf{sub}]$, lowering via `translate` yields the exact same five-instruction list `load x; push 4; push 1; sub; sub` by list associativity. Thus the target stutters for zero steps (`Star.nil`) while the source rank drops from $7$ to $6$; across the full run, $7$ source steps match $5$ target steps and both finish at stack $[6, 22]$.

:::annotated-formula Forward Simulation via State Translation and Path Lifting (`forward`, `forwardRun`)
$$
\frac{q \to_{S,\rho} q'}{\underbrace{\mathsf{translate}(q) \to_{T,\rho}^* \mathsf{translate}(q')}_{\text{One-step diagram (\texttt{forward})}}} \;\Longrightarrow\; \frac{q \to_{S,\rho}^* q'}{\underbrace{\mathsf{translate}(q) \to_{T,\rho}^* \mathsf{translate}(q')}_{\text{Path lifting (\texttt{forwardRun})}}}
$$
1. **1-to-1 execution steps (`literal`, `lookup`, `subtract`)**: Pushing a literal, looking up a variable, or subtracting two values matches the head target instruction (`push`, `load`, `sub`) in a one-step path (`.cons step .nil`).
2. **0-step decomposition stutter (`expand`)**: By list associativity, $\mathsf{compile}(l-r) \mathbin{++} \mathsf{lower}(k) = \mathsf{compile}(l) \mathbin{++} (\mathsf{compile}(r) \mathbin{++} (\mathsf{sub} :: \mathsf{lower}(k)))$, leaving `translate` unchanged and closing by `.nil`.
3. **Path lifting and trace extraction (`forwardRun`, `compiledTrace`)**: Concatenate the first matched segment with the induction hypothesis via `Star.trans`, then feed `sourceEval ρ e [] s` to obtain a terminating target run to `([], eval ρ e :: s)`.
:::

:::diagram tb-3-forward-simulation
Forward simulation square: each source transition $s \to_S s'$ matches either a non-empty target path $t \to_T^+ t'$ or a zero-step stutter ($t = t'$) accompanied by a strict well-founded decrease $\mathrm{rank}(s') < \mathrm{rank}(s)$.
:::

<!-- vnext-upgrade:principles-top-end -->

<a id="왜-1대1-잠금걸음-대응과-단순-전방-존재-증인만으로는-컴파일러-검증이-부족한가"></a>

### Why 1-to-1 Lockstep Matching and Plain Forward Simulation Alone Fall Short

Proving compiler correctness at the small-step level must overcome two structural mismatches right at the start. The first is a **step-granularity mismatch**. Demanding naive 1-to-1 lockstep matching—where every source transition $s \to_S s'$ advances the target by exactly one instruction $t \to_T t'$—breaks immediately both when the source decomposes a compound AST node $l - r$ into pending sub-tasks (consuming *zero* target instructions) and when a single high-level operation lowers to a multi-instruction sequence (consuming $k > 1$ target instructions). Yet allowing unrestricted zero-step matches (`Star.nil`) lets a diverging source loop match an already halted target state forever, which is why zero-step matches must strictly decrease a well-founded `rank` measure.

The second is a **direction mismatch between proof construction and safety**. Because users execute the compiled *target* binary, real compiler safety requires **backward behavioral refinement** $\mathrm{Beh}(T) \subseteq \mathrm{Beh}(S)$: every behavior the target exhibits must be permitted by the source. Compiler writers, however, translate syntax forward from source to target, making **forward simulation** ($s \to_S s'$ induces $t \to_T^* t'$) vastly easier to construct directly. On a nondeterministic target that harbors an extra crashing branch alongside its intended branch, forward simulation alone would happily pick the good branch as its existential witness and miss the crash! The signature move in verified compilers such as CompCert is to prove the natural forward simulation first and then combine it with **target transition determinism** to prove that the unique path the target *can* take is the safe path forward simulation already constructed—flipping forward existence into full backward refinement.

<a id="전이-폐포와-전방후방-시뮬레이션"></a>

### Transition Closures and Forward vs. Backward Simulation

A transition system defines a set of initial states, one-step transitions, and final observations. In models with observable events such as input and output, label transitions with traces and concatenate the labels of a finite path in order. Observations of infinite paths depend on the behaviors defined by the language. The expression machine here has no external events on transitions and observes the final stack once no work remains. The reflexive transitive closure $\to^*$ of the one-step relation $\to$ permits zero or more steps. Concatenating $a\to^*b$ and $b\to^*c$ yields $a\to^*c$. For the proof, remove the first step of the first path and concatenate its tail with the second path inductively.

State correspondence $R(s,t)$ says that source state $s$ and target state $t$ represent matching points in the same computation. One form of forward simulation derives $t\to_T^*t'$ and $R(s',t')$ for some $t'$ from $R(s,t)$ and source transition $s\to_S s'$. If labels are present, the target path’s event trace must match that of the source step. Separately, a target initial state must correspond to each source initial state, and if a related source state terminates, the target must terminate with the same result or admit a specified finishing path. Together these conditions construct a target path for a source’s finite terminating execution. The induction base uses the empty path. Each step concatenates the simulation path with the rest of the path supplied by induction.

Backward simulation requires a matching source path and a new correspondence for any target step from a related state. Quantification over initial states and conditions on termination and progress must reflect the behavioral inclusion claimed by the theorem. A forward proof with initial and normal final correspondence maps every source finite terminating path to a target terminating path. For infinite executions, show well-foundedness of repetitions of empty paths or a comparable progress condition. Existential quantification in the forward direction alone cannot constrain all nondeterministic target choices. Some verification uses additional properties such as target determinism, determinism with respect to traces, or source receptiveness to external input to establish behavioral inclusion. Check where in the semantics each such property holds.

<a id="라벨-경로의-귀납"></a>

### Induction on Labeled Paths

Let $u$ on transition $s\xrightarrow{u}s'$ be a finite list of events. The empty path has an empty label. If the first transition has label $u$ and the remaining path has label $v$, the full label is $u\mathbin{++}v$. Assume the one-step simulation gives a target path with the same label. Given a source path and an arbitrary target state related to its start, build a corresponding target path as follows.

1. When the source path is empty, its starting state is also its final state. Choose an empty target path and keep the current correspondence. Both labels are empty.
2. If the first source step is $s\xrightarrow{u}s_1$, apply one-step simulation to the given correspondence $R(s,t)$. Obtain target path $t\Rightarrow t_1$ with label $u$ and correspondence $R(s_1,t_1)$.
3. Apply the induction hypothesis to remaining source path $s_1\Rightarrow s'$. The relevant target state is the newly obtained $t_1$, instead of the earlier $t$. Obtain path $t_1\Rightarrow t'$ with label $v$ and new correspondence $R(s',t')$.
4. The two target paths join at $t_1$. Their concatenated label $u\mathbin{++}v$ agrees with the source path’s label. The final correspondence comes from the second path.

Since the one-step theorem asserts the existence of a matching target path, the induction hypothesis must allow an arbitrary starting target state. Composing two passes between different languages needs the same quantification. Whatever intermediate state the first pass produces for the start of a path, the second pass must continue from a corresponding state. Comparing final observations needs the initial and final correspondence premises in addition to trace preservation.

<a id="소스와-타깃을-맞추기"></a>

### Matching Source and Target

Source expressions are literals $n$, variables $x$, and differences $l-r$. Values are natural numbers with subtraction truncated at zero. Environment $\rho$ assigns a value to each variable, and both runs use the same environment. A source state consists of a list of pending tasks and a value stack. When the head task is $\mathsf{eval}(l-r)$, replace it with three items: $\mathsf{eval}(l)$, $\mathsf{eval}(r)$, and a result-subtraction task. This leaves the stack unchanged. Literal evaluation, variable lookup, and result subtraction each change the stack. A target state has the same kind of stack but a list of remaining instructions. Instructions `push` and `load` push values. `sub` pops the right operand first and the left operand second, then pushes left minus right. Both machines have stacks, but only the source can still have structured expressions to evaluate.

Translation $\mathsf{compile}$ emits `push` for a literal and `load` for a variable. For a difference it concatenates the left code, the right code, and `sub`. State translation $\mathsf{translate}$ concatenates the code for all pending tasks and preserves the stack. Take the simulation correspondence $R(s,t)$ to be $t=\mathsf{translate}(s)$. In the literal, variable, and arithmetic cases, the first translated instruction gives the same stack effect as the source step. In the decomposition case, translating the whole difference yields the same list as translating and concatenating the three decomposed tasks. List associativity equates the translated states, so the target path is empty. When there is no pending work, the translated code is empty and the stacks match, establishing the final condition.

Allowing empty matching paths requires examining infinite stuttering. If an infinite source run repeatedly matches zero target steps, the resulting target path may be finite. A common requirement is that a rank in a well-founded order decrease on zero-step matches, preventing unending stuttering. Here define the size of a literal or variable task to be 1 and that of a difference task to be the sum of the expression sizes plus 2. A result-subtraction task has size 1. Replacing a difference with two evaluation tasks and one subtraction decreases the size by 1. Each other transition removes a size-1 task. The natural-number size of all pending tasks therefore rules out infinite source paths in this example.

<a id="패스-합성과-분리-컴파일"></a>

### Pass Composition and Separate Compilation

With an intermediate language between passes, compose their correspondence relations. Composing first-pass relation $R_{12}$ with second-pass relation $R_{23}$ requires an intermediate state $m$ satisfying both $R_{12}(s,m)$ and $R_{23}(m,t)$. If the first pass matches a source step with an intermediate path, the second pass’s finite-path theorem turns that path into a target path. Combine the rank measures for stuttering and the initial, final, and trace conditions as required by the behavioral theorem. Thus a pass that changes intermediate state representation and a pass that changes registers and stack representation can use different invariants.

Separate compilation transforms units individually and links them later. To apply a whole-program translation theorem, also show how the linked target relates to the translation of the entire source. When linking results from the same compiler, establish that the translation relation for linkable modules persists under linking, then reuse closed-program simulation. When linking arbitrarily with modules written in other languages or with external libraries, specify open-module observations for calling conventions and public memory, and match both sides of the interface. Concatenating instruction lists here permits a later computation to continue. Module linking with calling conventions and global addresses requires a richer model.

<!-- vnext-upgrade:principles-bottom-start -->

| Axis | Forward Simulation | Backward Simulation |
| --- | --- | --- |
| Single-step obligation | Given $s \to_S s'$, construct a matching target path $\exists t',\; t \to_T^* t'$ | Given $t \to_T t'$, construct a matching source path $\exists s',\; s \to_S^* s'$ |
| Ease of construction | Directly follows how the compiler implements each source construct | Harder directly: must invert intermediate target machine states back to source steps |
| Nondeterministic target | Existential choice can pick one good target branch while ignoring extra faulty branches | Quantifies over every target transition, directly establishing refinement $B(T)\subseteq B(S)$ |
| Bridge between directions | With initial/final match and anti-stuttering rank, transports source runs forward | Recoverable from forward simulation when the target is deterministic (and source receptive) |

<!-- vnext-upgrade:principles-bottom-end -->

<a id="작은-손계산과-유도"></a>

## Small Hand Calculations and Derivations

<a id="7단계-소스-대-5단계-타깃-정렬-추적과-타깃-결정성을-통한-후방-전환"></a>

### Step-by-Step 7-vs-5 Aligned Simulation Trace and the Determinism Flip to Backward Refinement

Align all seven source transitions of $x - (4 - 1)$ under $\rho(x) = 9$ and initial bottom stack $[22]$ against the well-founded `rank` and the five executed target instructions connected via `translate` (abbreviating `L x = load x`, `P n = push n`, and `S = sub`):

```text
Src#   Pending source worklist        Stack       rank   Translated target code    Matched target segment
────   ────────────────────────────   ─────────   ────   ───────────────────────   ──────────────────────────
0      [eval(x - (4 - 1))]            [22]        7      [L x, P 4, P 1, S, S]     (initial state)
1      [eval x, eval(4 - 1), sub]     [22]        6      [L x, P 4, P 1, S, S]     0 steps (Star.nil, 7 → 6)
2      [eval(4 - 1), sub]             [9, 22]     5      [P 4, P 1, S, S]          1 step  (Target.load)
3      [eval 4, eval 1, sub, sub]     [9, 22]     4      [P 4, P 1, S, S]          0 steps (Star.nil, 5 → 4)
4      [eval 1, sub, sub]             [4, 9, 22]  3      [P 1, S, S]               1 step  (Target.push)
5      [sub, sub]                     [1,4,9,22]  2      [S, S]                    1 step  (Target.push)
6      [sub]                          [3, 9, 22]  1      [S]                       1 step  (Target.subtract)
7      []                             [6, 22]     0      []                        1 step  (Target.subtract)
```

Now trace in three steps how combining this forward path (`compiledTrace`) with **target determinism** (`∀ a b₁ b₂, Target ρ a b₁ → Target ρ a b₂ → b₁ = b₂`, formalized as `targetDeterministic` in [TB-6](tb-6.md)) immediately upgrades forward existence into backward safety:

1. **Forward witness path**: `compiledTrace ρ e [22]` constructs a finite path $\pi : t_0 \to_{T,\rho}^* t_f$ from initial configuration $t_0 = (\mathsf{compile}\,e, [22])$ to normal halted state $t_f = ([], [6, 22])$.
2. **Path uniqueness by induction on $\pi$**: Suppose the target machine actually executes *any* maximal path $\pi' : t_0 \to_{T,\rho}^* u$ reaching an irreducible state $u$. When $\pi$ is empty ($t_0 = t_f = ([], [6, 22])$), empty code admits no outgoing `Target` transition, forcing $u = t_f$. When $\pi$ begins with $t_0 \to_{T,\rho} t_1$ followed by $t_1 \to_{T,\rho}^* t_f$, state $t_0$ is not irreducible (witnessed by $t_1$), so $\pi'$ must also take some first step $t_0 \to_{T,\rho} u_1$; target determinism forces $u_1 = t_1$, and the induction hypothesis at $t_1$ forces $u = t_f$!
3. **Backward refinement corollary**: **Every** maximal target execution starting from `(compile e, [22])` is prevented from diverging or getting stuck on an underflowed `sub` and must terminate uniquely at stack $[6, 22]$.

In $\rho(x)=9$ translate $x-(4-1)$ for stack $[22]$. Initially the only task evaluates the whole expression. Decomposing the difference gives tasks to evaluate $x$, evaluate $(4-1)$, and subtract the results. Both states translate to code `load x; push 4; push 1; sub; sub` and stack $[22]$. The target therefore stays in place during source decomposition. Variable evaluation then matches target instruction `load x` and yields $[9,22]$. Decomposing the inner difference again leaves the translated state unchanged. Evaluating the two literals gives $[4,9,22]$ and $[1,4,9,22]$. The inner subtraction pushes $4-1=3$ to produce $[3,9,22]$, and the outer pushes $9-3=6$ to produce $[6,22]$. No tasks or instructions remain.

Given arbitrary pending work $k$ and initial stack $s$, start by prepending one expression evaluation task before $k$. The source can push the result of $\mathsf{eval}$ and reach $k$. In the difference case, after decomposition the tail during evaluation of $l$ consists of evaluation of $r$, a subtraction, and $k$. At the end of that path the initial stack for $r$ already contains the value of $l$. Apply both induction hypotheses with modified tails and stacks, then append one subtraction transition to get the full path. Choose $k=[]$ at the end and pass the path to forward simulation to obtain termination of the compiled program.

In a labeled language, a source output step could be implemented by a target internal step, the corresponding output, and another internal step. If the source records marker 5 once and terminates, the target can move a value into a register, record 5, and perform cleanup while still producing overall trace $[5]$. To prove path composition, relate target $t'$ obtained from the first match to the start of the remaining source path. The induction hypothesis must return a target path beginning at that $t'$. Fixing the correspondence to the initial target state would prevent concatenating states and labels in the next induction step.

<a id="정체-두-번과-실제-명령의-경계"></a>

### Two Stutters and the Boundaries of Executed Instructions

Write the initial source task of the preceding execution as $[\mathsf{eval}(x-(4-1))]$. On the left of outer decomposition is the code for the entire difference. On the right is the concatenation of the code for $x$, the code for the inner difference, and one subtraction. Translating the inner difference emits 4, then 1, then a subtraction. Either parenthesization of the concatenation gives the same initial five target instructions. Both stacks are $[22]$, establishing initial correspondence. After the first actual instruction `load`, both stacks are $[9,22]$. Decomposing the inner difference on the source leaves the remaining target code `push 4; push 1; sub; sub` unchanged. The second stutter comes at a different point from the first. In both cases the same target state matches the new source state without consuming an instruction, so finite-path induction appends the same kind of base path.

Count task sizes in the example. The variable has size 1 and the inner difference size $1+1+2=4$, giving initial size $1+4+2=7$. The three tasks just after outer decomposition have total size $1+4+1=6$. After variable lookup, $4+1=5$ remains. Just after inner decomposition there are two literal evaluations and two subtractions, for size 4. The two literal steps and two subtraction steps consume one task each, reaching 0. The target moves only five times in total. Following the states step by step shows why state correspondence and the final result survive the difference between seven source steps and five target instructions.

For a language with infinite runs, the rank need not decrease at every source step. It need only decrease throughout runs of empty matching paths. Suppose an infinite source execution matches only finitely many target transitions. After the last target transition, every match is a stutter. The rank then decreases infinitely often in a single descending chain, contradicting well-foundedness. Thus the match for an infinite execution also produces infinitely many actual target transitions. The trace observation for divergence must still be specified separately.

<a id="반례와-가정"></a>

## Counterexamples and Assumptions

Requiring equal step counts fails when the source first decomposes a difference. Executing the target’s first instruction changes the stack, breaking correspondence with the translated source state immediately after decomposition. After defining the granularity of transitions, decide whether to permit stuttering and multi-step matches. Conversely, unrestricted zero-step matching could relate a source that repeatedly steps to itself to an already terminated target. This satisfies a local step condition but fails divergence preservation.

If a nondeterministic target can produce both the normal result and an arbitrary error, a forward simulation can select its normal branch to match the normal source step. The error execution still has no source counterpart. Obtaining a normal result in testing is a different condition from preserving semantics for every target behavior. In this machine the instruction and stack determine the next state, and `sub` has no transition from an undersized stack. The terminating path for compiled code provides an execution that does not get stuck. Since the current instruction and stack determine a unique next state, no alternative execution from that initial state can get stuck either. This last conclusion uses transition determinism.

<a id="닫힌-패스와-링크에서-실패하는-조건"></a>

### Failures of Conditions for Closed Passes and Linking

Two source modules can use the same type for passing a natural number while their target modules use incompatible conventions, one passing the argument on the stack and the other expecting it in a register. For example, the caller pushes 4 and the callee reads the old register value 7. If the callee adds 1 to its argument, the source returns 5 and the linked target returns 8. Verifying each component against its own convention does not justify the combination. A common linking relation must specify argument locations, return locations, and live resources to exclude the counterexample.

Backward step correspondence also requires the full final condition. Let the target already be finished with observation 1 and no transitions, and let the source likewise be finished with 0. Even if their initial states are related, there are no target steps to test, so the local backward step condition holds vacuously. The obligation to compare final values immediately fails. Unlike the forward example with an extra target branch, this failure occurs even when both sides are deterministic.

<!-- vnext-upgrade:scope-start -->

| Dropped Premise | Where the Proof Breaks | Concrete Counterexample |
| --- | --- | --- |
| Drop **reflexivity (`Star.nil`)** from path closure (require $\to^+$) | `expand` branch of `forward` has identical translated endpoints and cannot take a step | Executing the target's leading `push`/`load` during $l-r$ decomposition mutates the stack and breaks $R$ |
| Drop **well-founded rank decrease (`rankDrops`)** on zero-step matches | Infinite-stuttering argument for divergence preservation collapses | An infinite self-loop $s \to_S s$ trivially matches an already halted target $t$ via zero steps forever |
| Omit **final-observation agreement** in backward simulation | Halted states have zero outgoing steps, satisfying local step matching vacuously | Halted source returning $0$ and halted target returning $1$ pass local backward step checks yet disagree |

<!-- vnext-upgrade:scope-end -->

<a id="lean-검증"></a>

## Lean Verification

<!-- vnext-upgrade:lean-start -->

**Proof strategy.** Factor the proof into three clean layers: the **one-step diagram (`forward`)**, **path lifting (`forwardRun`)**, and **source evaluation (`sourceEval`)**. In the `expand` case of `forward`, do not search for a target step—normalize list concatenation via `List.append_assoc` so both translated states coincide, then supply `.nil`. In `sourceEval`, evaluating $l-r$ changes both the pending work suffix (`.eval r :: .sub :: ks`) and the intermediate stack (`eval ρ l :: s`), so `induction e generalizing ks s` is essential to keep both quantified in the induction hypotheses.

**Verified declarations (`PLDeep.TB3`)** · [`Expr`](../lean/PLDeep/TB3.lean#Expr) · [`compile`](../lean/PLDeep/TB3.lean#compile) · [`Work`](../lean/PLDeep/TB3.lean#Work) · [`lower`](../lean/PLDeep/TB3.lean#lower) · [`Source`](../lean/PLDeep/TB3.lean#Source) · [`Target`](../lean/PLDeep/TB3.lean#Target) · [`Star`](../lean/PLDeep/TB3.lean#Star) · [`Star.trans`](../lean/PLDeep/TB3.lean#Star.trans) · [`translate`](../lean/PLDeep/TB3.lean#translate) · [`forward`](../lean/PLDeep/TB3.lean#forward) · [`workSize`](../lean/PLDeep/TB3.lean#workSize) · [`rank`](../lean/PLDeep/TB3.lean#rank) · [`rankDrops`](../lean/PLDeep/TB3.lean#rankDrops) · [`forwardRun`](../lean/PLDeep/TB3.lean#forwardRun) · [`sourceEval`](../lean/PLDeep/TB3.lean#sourceEval) · [`compiledTrace`](../lean/PLDeep/TB3.lean#compiledTrace)

<!-- vnext-upgrade:lean-end -->

In the [chapter module](../lean/PLDeep/TB3.lean), `Star` has constructors for an empty path and for prepending a step. `translate` lowers tasks and preserves the stack. In the next theorem, `expand` normalizes the association of list concatenation to equate the translated states. For each of the three execution transitions, supply one target transition and an empty suffix path.

```lean
theorem forward {ρ : Env} {q q'} (h : Source ρ q q') :
    Star (Target ρ) (translate q) (translate q') := by
  cases h with
  | literal => exact .cons .push .nil
  | lookup => exact .cons .load .nil
  | subtract => exact .cons .subtract .nil
  | expand =>
    simp only [translate, lower, compile, List.append_assoc, List.singleton_append]
    exact .nil
```

`forwardRun` uses `Star.trans` to join the first path to the induction hypothesis for the remainder. In `sourceEval`, both subexpressions use hypotheses generalized over the suffix and stack. The terminating path is extracted below. Pushing just the expression’s value above an arbitrary initial stack connects to the function execution specification in the [project chapter](tb-6.md).

```lean
theorem compiledTrace (ρ : Env) (e : Expr) (s : Stack) :
    Star (Target ρ) (compile e, s) ([], eval ρ e :: s) := by
  simpa [translate, lower] using forwardRun (sourceEval ρ e [] s)
```

<a id="연습"></a>

## Exercises

<!-- vnext-upgrade:board-start -->

:::proof-exercise Board Proof Exercise · Zero-Step Translation Invariance and Rank Decrease on Decomposition
For the source decomposition step $q = (\mathsf{eval}(l-r)::k,\; s) \to_{S,\rho} (\mathsf{eval}(l)::\mathsf{eval}(r)::\mathsf{sub}::k,\; s) = q'$, prove on paper that (1) $\mathsf{translate}(q) = \mathsf{translate}(q')$, yielding $\mathsf{translate}(q) \to_{T,\rho}^* \mathsf{translate}(q')$, and (2) under $|c|=1$, $|l-r|=|l|+|r|+2$, and $\mathrm{rank}(\mathsf{sub}::k)=1+\mathrm{rank}(k)$, $\mathrm{rank}(q') < \mathrm{rank}(q)$.

<details><summary>Hint</summary>

Unfold `lower` and `compile` on both sides to spot where list concatenation associativity applies, and compare the constant offsets $+2$ vs. $+1$ after canceling $\mathrm{rank}(k)$.

</details>

<details><summary>Proof outline</summary>

1. Unfold $\mathsf{lower}(\mathsf{eval}(l-r)::k) = (\mathsf{compile}(l) \mathbin{++} \mathsf{compile}(r) \mathbin{++} [\mathsf{sub}]) \mathbin{++} \mathsf{lower}(k)$.
2. Reassociate `++` and rewrite `[sub] ++ lower k` to `sub :: lower k` to match $\mathsf{lower}(q'.1)$; since stack $s$ is unchanged, conclude by `Star.nil` (`forward`).
3. Compute $\mathrm{rank}(q.1) = |l| + |r| + 2 + \mathrm{rank}(k)$ and $\mathrm{rank}(q'.1) = |l| + |r| + 1 + \mathrm{rank}(k)$, giving strict decrease by $1$ (`rankDrops`).

</details>
:::

<!-- vnext-upgrade:board-end -->

1. Translate $3-(8-6)$ and write the successive stacks.

<details><summary>Solution</summary>

The code is `push 3; push 8; push 6; sub; sub`. Starting from an empty stack, the order is $[3]$, $[8,3]$, $[6,8,3]$, $[2,3]$, and $[1]$.

</details>

2. Write the equation showing that source decomposition decreases the task size by 1.

<details><summary>Solution</summary>

The old evaluation task has size $|l|+|r|+2$, while the three new tasks have size $|l|+|r|+1$. The tail has the same size on each side, so the total drops by 1.

</details>

3. Which simulation case breaks if reflexivity is removed from reflexive transitive closure?

<details><summary>Solution</summary>

The translations before and after decomposing a difference are identical, so the match needs an empty path. Forcing at least one step would make the target consume an instruction, with no way to return to the same state.

</details>

4. A source step has label $[5]$, and the first pass matches it with three intermediate transitions labeled $[]$, $[5]$, and $[]$. What must be compared when composing with a second pass?

<details><summary>Solution</summary>

The intermediate path’s observation is $[]\mathbin{++}[5]\mathbin{++}[]=[5]$. If the second pass preserves each of the three labels and matches each end state to the next start state, the concatenated target label is also $[5]$. Event 5 occurs once, and the other intermediate transitions are internal.

</details>

5. In Lean, obtain the target termination path of the hand calculation with environment $\rho(0)=9$ and stack $[22]$.

<details><summary>Solution</summary>

Apply `compiledTrace` to the constant-9 environment, the example expression, and the stack. Unfolding compilation and expression evaluation reduces to the desired state. [Lean solution](../lean/PLDeep/Solutions/TB3.lean)

</details>

6. The first transition of an intermediate path has an empty trace, the next emits $[5]$, and the last emits $[8]$. Under what premises does composition preserve the full observation even when the second pass implements each step in several steps?

<details><summary>Solution</summary>

Each matching path must emit the same label, and the end of one path must correspond to the next start. Concatenating the three paths gives label $[]\mathbin{++}[5]\mathbin{++}[8]=[5,8]$. The number of implementation steps is immaterial, but reversing events 5 and 8 would violate the two original matches taken together.

</details>

[Additional workbook exercises for TB-3](../workbook/tb-3.md)

<a id="용어풀이"></a>

## Glossary

| Korean | English | Meaning |
| --- | --- | --- |
| 전방 시뮬레이션 | forward simulation | A relation constructing a target path corresponding to one source step. |
| 후방 시뮬레이션 | backward simulation | A relation constructing a source path corresponding to one target step. |
| 정체 | stuttering | A step on one side is matched by an empty path on the other. |
| 패스 | compiler pass | A compilation stage translating programs from one language to the next representation. |
| 분리 컴파일 | separate compilation | Translate modules individually and then link their results. |

<a id="출처와-더-읽기"></a>

## Sources and Further Reading

- Xavier Leroy, *A Formally Verified Compiler Back-end*, *Journal of Automated Reasoning*, 2009. Small-step semantics and stepwise simulation. [Open author copy](https://arxiv.org/abs/0902.2137)
- Jeehoon Kang et al., *Lightweight Verification of Separate Compilation*, POPL, 2016. Verification of separate compilation by reusing closed simulations. [POPL paper](https://software.imdea.org/advent-project/pubs/popl2016-sepcompcert.pdf)
- *Programming Languages*, an open PL textbook, Appendix A.1. Expression compilation and finite paths. [Repository](https://github.com/Maokami/programming-languages/blob/main/verso/PLBook/AppA1.lean)

<a id="학습-점검"></a>

### Check Your Understanding

- [ ] State which path is constructed for a step of forward simulation and which for backward simulation.
- [ ] Explain repeated stuttering under empty matches and the purpose of the rank.
- [ ] Find where Lean’s `forwardRun` lifts one-step matching to an execution path.
- [ ] Compare what is preserved in the CompCert transition system and in this chapter’s small machine.
