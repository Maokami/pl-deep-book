<!-- source-sha256: 142c975b34db440cb74e3075c5431e433da7bbbcbb421ff2eedbfa2037aae1dd -->
<a id="tb-4-itrees와-상호작용-의미론-추가-연습"></a>

# TB-4 ITrees and Interaction Semantics · Additional Exercises

[Main chapter TB-4](../content/tb-4.md)

<a id="1-손-계산유도-2"></a>

## 1. Hand Calculation and Derivation · ★2

<details>
<summary>Question</summary>

State A requests a read. On false it returns to A, and on true it proceeds to B. B writes 7 and goes to C, which returns 4. Give the depth-4 prefix of A and list all response sequences whose return is visible in it. List read children in false, true order.

</details>

<details>
<summary>Hint</summary>

The false child of A contains its depth-3 prefix.

</details>

<details>
<summary>Solution</summary>

Let D be cut. The depth-1 prefix is read(D,D). The depth-2 prefix is read(read(D,D),write(7,D)), and the depth-3 prefix is read(read(read(D,D),write(7,D)),write(7,ret(4))). At depth 4, use this depth-3 prefix as the false child and B’s depth-3 prefix write(7,ret(4)) as the true child. Seeing a return needs three layers for the last read, write, and return. At most one false response can precede these layers, so the only response sequences with a visible return are [true] and [false, true].

</details>

<a id="2-손-계산유도-2"></a>

## 2. Hand Calculation and Derivation · ★2

<details>
<summary>Question</summary>

In a finite prefix, bind replaces actual ret(v) leaves with continuation prefix F(v) and retains cut. Let P = read(ret(0),write(8,ret(1))) and F(v) = write(v+2,ret(v)). Compute binding P and then truncating at depth 2, and truncating P at depth 2 and then binding. What happens if the latter result is truncated again at depth 2?

</details>

<details>
<summary>Hint</summary>

P’s return leaves are at different depths.

</details>

<details>
<summary>Solution</summary>

Binding first gives read(write(2,ret(0)),write(8,write(3,ret(1)))). Truncating it to depth 2 gives read(write(2,cut),write(8,cut)). Truncating first gives read(ret(0),write(8,cut)). Binding leaves the true branch’s cut in place and gives read(write(2,ret(0)),write(8,cut)). This still has ret(0) beyond the depth-2 budget. Truncating again at depth 2 cuts that return, matching the first result.

</details>

<a id="3-손-계산유도-3"></a>

## 3. Hand Calculation and Derivation · ★3

<details>
<summary>Question</summary>

Three state models A, B, C share an observation signature. There is a strong bisimulation R between A and B and a strong bisimulation Q between B and C. Define T(a,c) by existence of a B state b with R(a,b) and Q(b,c). Derive from the one-layer conditions that T is a strong bisimulation.

</details>

<details>
<summary>Hint</summary>

The successor of middle state b witnesses the relation between the other successors.

</details>

<details>
<summary>Solution</summary>

Choose b witnessing T(a,c). The one-layer conditions for R and Q make the node kinds of a, b, and c agree. For returns, the values of a and b agree and those of b and c agree, so a and c agree with no further obligation. For an internal step with successors a′, b′, c′, obtain R(a′,b′) and Q(b′,c′), so b′ witnesses T(a′,c′). Writes give the same successor argument and written values equal to the middle value, hence equal to each other. In a read pass arbitrary response x to all three continuations. Since R(kA(x),kB(x)) and Q(kB(x),kC(x)), kB(x) witnesses T(kA(x),kC(x)). This applies to false and true and closes the one-layer condition.

</details>

<a id="4-반례-찾기-2"></a>

## 4. Find a Counterexample · ★2

<details>
<summary>Question</summary>

Refute “Two programs with equal final return value, remaining queue, and log on initial queues [false, true] and [true, false] have equal results from every queue of length 2.” Require both programs to read exactly twice, write once, and return 0 on every run.

</details>

<details>
<summary>Hint</summary>

The tested queues always give two different responses.

</details>

<details>
<summary>Solution</summary>

P reads twice, writes 1 if the responses agree and 0 otherwise, and returns 0. Q reads twice, writes 0 regardless of the responses, and returns 0. The two test queues give distinct responses, so both programs return 0 with an empty queue and log [0]. On [true, true], however, P logs [1] and Q logs [0]. Both programs obey the required read and write counts and return value throughout.

</details>

<a id="5-반례-찾기-2"></a>

## 5. Find a Counterexample · ★2

<details>
<summary>Question</summary>

Use only positive budgets to refute “Since truncations commute, applying two budgets equals truncating once at their maximum.” Explain whether the counterexample also refutes commutativity.

</details>

<details>
<summary>Hint</summary>

Check whether the larger budget can restore a return erased by the smaller one.

</details>

<details>
<summary>Solution</summary>

Take P = write(6,ret(2)) and budgets 1 and 2. Truncation at 2 preserves P, and truncation at 1 gives write(6,cut). Applying 2 then 1 gives write(6,cut). Applying 1 then 2 also gives write(6,cut), since cut stays cut. Truncating once at the larger budget 2 instead gives write(6,ret(2)). Thus the example refutes the claim about the maximum budget while both orders of truncation still agree.

</details>

<a id="6-lean-증명-1"></a>

## 6. Lean Proof · ★1

<details>
<summary>Question</summary>

In an arbitrary state model, prove in Lean that if the initial state’s first observation is a return, its prefix at every positive depth is that return.

```lean
-- theorem exercise6 : ∀ (S : Type) (step : S → PLDeep.TB4.View S) (s : S) (v n : Nat), step s = PLDeep.TB4.View.ret v → PLDeep.TB4.observe step (n + 1) s = PLDeep.TB4.Prefix.ret v
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Unfold observe once at positive depth and use the premise about the first observation.

</details>

<details>
<summary>Solution</summary>

At depth n+1, observe inspects step s. Rewrite to ret v using the given equality and take the return branch. That branch has no recursive call and yields ret v regardless of remaining depth n.

The verified proof is `exercise6` in [lean/PLDeep/Workbook/TB4.lean](../lean/PLDeep/Workbook/TB4.lean).

</details>

<a id="7-lean-증명-2"></a>

## 7. Lean Proof · ★2

<details>
<summary>Question</summary>

For two models with different state types, prove in Lean that equality of depth-2 observations implies equality at depth 1.

```lean
-- theorem exercise7 : ∀ (S T : Type) (f : S → PLDeep.TB4.View S) (g : T → PLDeep.TB4.View T) (s : S) (t : T), PLDeep.TB4.observe f 2 s = PLDeep.TB4.observe g 2 t → PLDeep.TB4.observe f 1 s = PLDeep.TB4.observe g 1 t
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Apply the same truncation function to both sides of the depth-2 equality.

</details>

<details>
<summary>Solution</summary>

Apply depth-1 truncation to the equality of depth-2 prefixes. Since 1≤2, coherence applies on both sides. Replace each side by its direct depth-1 observation to get the goal.

The verified proof is `exercise7` in [lean/PLDeep/Workbook/TB4.lean](../lean/PLDeep/Workbook/TB4.lean).

</details>

<a id="8-lean-증명-3"></a>

## 8. Lean Proof · ★3

<details>
<summary>Question</summary>

Prove in Lean that truncating any prefix p twice at the same budget n gives the same result as truncating once. Do not assume p was generated by a state model.

```lean
-- theorem exercise8 : ∀ (n : Nat) (p : PLDeep.TB4.Prefix), PLDeep.TB4.truncate n (PLDeep.TB4.truncate n p) = PLDeep.TB4.truncate n p
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Generalize p when inducting on n so the hypothesis applies to both read children separately.

</details>

<details>
<summary>Solution</summary>

At budget 0 both sides are cut. At positive budget, cut and return are preserved. Internal steps and writes retain their constructors and truncate only their child at a smaller budget, so one induction hypothesis suffices. For a read, apply it to both children separately. Simplify both sides with the constructor-specific truncation rules and the induction hypothesis.

The verified proof is `exercise8` in [lean/PLDeep/Workbook/TB4.lean](../lean/PLDeep/Workbook/TB4.lean).

</details>
