<!-- source-sha256: b9d0fd082045600c22be6be954dc8946ad6043c8f55ffb3f06fec9f68a950e5a -->
<a id="tb-3-합성적-의미론과-시뮬레이션-추가-연습"></a>

# TB-3 Compositional Semantics and Simulation · Additional Exercises

[Main chapter TB-3](../content/tb-3.md)

<a id="1-손-계산유도-2"></a>

## 1. Hand Calculation and Derivation · ★2

<details>
<summary>Question</summary>

Let d(e) count the difference nodes in expression e. Prove by structural induction that the difference between source task size workSize e and target code length is d(e). Express the size relationship without subtraction.

</details>

<details>
<summary>Hint</summary>

A difference node contributes 2 to task size and 1 to code length.

</details>

<details>
<summary>Solution</summary>

Prove workSize e = length(compile e) + d(e). For a literal or variable both sizes are 1 and there are no difference nodes. For e = l−r, the task size is workSize l + workSize r + 2. Substituting both induction hypotheses and regrouping gives (length(compile l) + length(compile r) + 1) + (d(l) + d(r) + 1). The first parentheses count the translated code including its final sub. The second counts differences including the root.

</details>

<a id="2-손-계산유도-2"></a>

## 2. Hand Calculation and Derivation · ★2

<details>
<summary>Question</summary>

Consider a stack-underflow check that scans tasks from the head of the list. At height h an eval task increases the height to h+1. A subtraction task is allowed only if h≥2 and decreases the height to h−1. For task list k and initial stack s, prove that the check succeeds exactly when the source can reach an empty task list from (k,s).

</details>

<details>
<summary>Hint</summary>

At a leading eval, use the chapter’s evaluation path together with determinism of source transitions.

</details>

<details>
<summary>Solution</summary>

Induct on k while keeping the initial stack arbitrary. For an empty list the check passes and execution is already finished. If the first task is eval e, the chapter’s evaluation path reaches the tail tasks with stack height |s|+1. The first task and stack uniquely determine source transitions, and an empty task list has no transition, so every terminating path must follow this evaluation path as a prefix. Thus termination is equivalent to termination from the tail state, and by induction to checking at |s|+1. For a leading subtraction at height 0 or 1 there is no transition, so both checking and termination fail. At height at least 2 the unique step reaches the tail at height |s|−1, and the induction hypothesis gives the equivalence.

</details>

<a id="3-손-계산유도-3"></a>

## 3. Hand Calculation and Derivation · ★3

<details>
<summary>Question</summary>

Consider a deterministic target system with a path of length n from initial t₀ to normal final state f. Final states have no outgoing transitions. Prove that every finite path from t₀ is a prefix of the given one and that every execution that cannot be extended ends exactly after n steps at f.

</details>

<details>
<summary>Hint</summary>

If both paths take a first step, determinism gives the same destination for that step.

</details>

<details>
<summary>Solution</summary>

Induct on length n of the given terminating path. If n=0, t₀=f and there is no outgoing transition, so only the empty path is possible. For n>0, an empty comparison path is immediately a prefix. Otherwise determinism equates the first destinations. Induction from that common state makes the remaining path a prefix. Thus paths shorter than n can extend along the next step of the given path, while a path of n steps ends at f and cannot extend. An infinite execution would have a prefix of length n+1, which is impossible.

</details>

<a id="4-반례-찾기-2"></a>

## 4. Find a Counterexample · ★2

<details>
<summary>Question</summary>

Refute “With state translation as correspondence, a target step can always be matched backward by exactly one source step.” The target start must be the translation of an actual source state.

</details>

<details>
<summary>Hint</summary>

The initial source step of evaluating a difference consumes no target instructions.

</details>

<details>
<summary>Solution</summary>

Start at source ([eval(5−2)], []). The target start is ([push 5, push 2, sub], []), which steps to ([push 2, sub], [5]). The only source step decomposes to ([eval 5, eval 2, result subtraction], []). This new source state still translates to the target start, so it does not correspond to the target destination. Only after two source steps, decomposition followed by evaluating the literal, does the source correspond to the destination.

</details>

<a id="5-반례-찾기-3"></a>

## 5. Find a Counterexample · ★3

<details>
<summary>Question</summary>

Refute “If a natural-number rank decreases each time an empty target path is used as a match, then a target execution matching an infinite source execution produces infinitely many observable events.” Require both systems to be deterministic and labels preserved at every match.

</details>

<details>
<summary>Hint</summary>

Taking a transition need not produce a nonempty label.

</details>

<details>
<summary>Solution</summary>

The source has just one empty-labeled transition from initial s to s. The target likewise has one empty-labeled transition from initial t to t. Both states are nonfinal. Take R={(s,t)}. Match each source step by one target step, preserving labels. Both systems are deterministic. A constant rank of 0 satisfies the decrease condition vacuously, since no match uses an empty path. The matching target takes infinitely many steps but produces zero events.

</details>

<a id="6-lean-증명-1"></a>

## 6. Lean Proof · ★1

<details>
<summary>Question</summary>

For arbitrary environment and stack tail, prove a target path for one sub instruction consuming top r and the next value l and pushing l−r. The remaining code cs must be preserved.

```lean
-- theorem exercise6 : ∀ (ρ : PLDeep.TB3.Env) (cs : List PLDeep.TB3.Instr) (l r : Nat) (s : PLDeep.TB3.Stack), PLDeep.TB3.Star (PLDeep.TB3.Target ρ) (PLDeep.TB3.Instr.sub :: cs, r :: l :: s) (cs, (l - r) :: s)
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Append an empty path after one subtraction step.

</details>

<details>
<summary>Solution</summary>

Target.subtract matches the given stack and code exactly. Append Star.nil starting and ending at its destination to obtain the path.

The verified proof is `exercise6` in [lean/PLDeep/Workbook/TB3.lean](../lean/PLDeep/Workbook/TB3.lean).

</details>

<a id="7-lean-증명-2"></a>

## 7. Lean Proof · ★2

<details>
<summary>Question</summary>

Prove that every finite target path beginning at final state ([],s) ends at that state.

```lean
-- theorem exercise7 : ∀ (ρ : PLDeep.TB3.Env) (s : PLDeep.TB3.Stack) (q : List PLDeep.TB3.Instr × PLDeep.TB3.Stack), PLDeep.TB3.Star (PLDeep.TB3.Target ρ) ([], s) q → q = ([], s)
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

A nonempty path would require a first transition from empty code.

</details>

<details>
<summary>Solution</summary>

Split on the path constructor. For an empty path the two endpoints agree by reflexivity. A nonempty path needs a first target transition, but all three target transition constructors require nonempty starting code.

The verified proof is `exercise7` in [lean/PLDeep/Workbook/TB3.lean](../lean/PLDeep/Workbook/TB3.lean).

</details>

<a id="8-lean-증명-3"></a>

## 8. Lean Proof · ★3

<details>
<summary>Question</summary>

For arbitrary task lists a,b, prove that lowering their concatenation equals concatenating their respective lowered code.

```lean
-- theorem exercise8 : ∀ (a b : List PLDeep.TB3.Work), PLDeep.TB3.lower (a ++ b) = PLDeep.TB3.lower a ++ PLDeep.TB3.lower b
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Induct on a. For a head eval task, use associativity of list concatenation.

</details>

<details>
<summary>Solution</summary>

For empty a, unfold the definitions. For head eval e, separate the tail translation by the induction hypothesis and reassociate the concatenation of compile e and the two tail codes. For a result-subtraction head, apply the induction hypothesis after the matching sub on both sides.

The verified proof is `exercise8` in [lean/PLDeep/Workbook/TB3.lean](../lean/PLDeep/Workbook/TB3.lean).

</details>
