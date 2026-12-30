<!-- source-sha256: 04ac34a9f50d72ab98faa05e9e9cdb0f977c84730933fb352b5fca14db2a591a -->
<a id="tb-5-검증된-컴파일과-번역-검증-추가-연습"></a>

# TB-5 Verified Compilation and Translation Validation · Additional Exercises

[Main chapter TB-5](../content/tb-5.md)

<a id="1-손-계산유도-1"></a>

## 1. Hand Calculation and Derivation · ★1

<details>
<summary>Question</summary>

Write stacks with the top at the left. Calculate the symbolic execution of `sub; push 4; sub` step by step from symbolic stack [x, 9, y]. Then concretize the initial stack at ρ(x)=7, ρ(y)=6 and run the same code.

</details>

<details>
<summary>Hint</summary>

`sub` uses the top entry as its right operand.

</details>

<details>
<summary>Solution</summary>

The first `sub` pops right operand x and left operand 9 to give [9−x, y]. After `push 4` the stack is [4, 9−x, y], and after final `sub` it is [(9−x)−4, y]. Neither subtraction folds because its two operands are not both literals. Concrete execution goes from [7, 9, 6] to [2, 6], [4, 2, 6], and [0, 6]. The final 2−4 truncates to zero for natural numbers. Evaluating the final symbolic stack in this environment also gives [0, 6].

</details>

<a id="2-손-계산유도-2"></a>

## 2. Hand Calculation and Derivation · ★2

<details>
<summary>Question</summary>

For a code segment starting at stack height h, calculate the net height change for each prefix. `push` and `load` change it by +1, and `sub` by −1. Derive a formula for the least h that allows all instructions to execute without failure, and apply it to `sub; load x; sub; sub; push 7`.

</details>

<details>
<summary>Hint</summary>

Impose the lower bound 2 only just before each `sub`.

</details>

<details>
<summary>Solution</summary>

Let dⱼ be the net height change just before instruction j. If execution has succeeded up to then, the height is h+dⱼ. Thus every `sub` position requires h≥2−dⱼ. Conversely, if h satisfies these constraints, induction over the instructions gives the computed height at every step and two operands for each `sub`. `push` and `load` impose no height constraint. The least h is therefore the maximum of 0 and all 2−dⱼ at `sub` positions. The changes just before the three `sub` positions are 0, 0, and −1, so minimum height is 3. The actual heights are 3→2→3→2→1→2.

</details>

<a id="3-손-계산유도-3"></a>

## 3. Hand Calculation and Derivation · ★3

<details>
<summary>Question</summary>

Let S(i), M(i), and T(i) be the source, intermediate, and target behavior sets for input i. The first pass ensures M(i)⊆S(i) under P(i), and the second ensures T(i)⊆M(i) under Q(i). Separately, P(i) plus absence of a failure observation in M(i) gives Q(i). Which source condition excluding failures is sufficient to compose the guarantees for every input satisfying P(i)? Use it to derive both inclusion and absence of target failure.

</details>

<details>
<summary>Hint</summary>

Suppose the failure observation belongs to the intermediate behavior set and use the first inclusion.

</details>

<details>
<summary>Solution</summary>

It suffices that S(i) exclude failure for every i with P(i). Fix arbitrary such i. By the first pass inclusion, failure in M(i) would give failure in S(i), so M(i) excludes failure. The linking condition gives Q(i). Apply the second pass theorem to get T(i)⊆M(i), and compose with the first inclusion to derive T(i)⊆S(i). Since the source excludes failure, this final inclusion excludes it from the target as well. The argument only covers inputs satisfying P(i).

</details>

<a id="4-반례-찾기-2"></a>

## 4. Find a Counterexample · ★2

<details>
<summary>Question</summary>

A faulty normalizer replaces a−(b−c) by (a−b)+c for arbitrary natural-number expressions. Here + is natural-number addition available only in this exercise’s hypothetical extension. Give literals for which the values differ and b−c does not truncate.

</details>

<details>
<summary>Hint</summary>

Keep b≥c while making a−b truncate.

</details>

<details>
<summary>Solution</summary>

Take a=2, b=5, and c=2. Then b−c=3 uses no truncation. The original expression gives 2−3=0, while the transformed expression gives (2−5)+2=0+2=2. Even without truncation in the inner subtraction, truncating a−b on the transformed side breaks the equality.

</details>

<a id="5-반례-찾기-2"></a>

## 5. Find a Counterexample · ★2

<details>
<summary>Question</summary>

Observe behaviors as pairs (output trace, return value). A validator compares the sets of possible traces and possible return values separately and accepts whenever each target set is included in the corresponding source set. Give a counterexample with those sets equal between source and target but the target pairs failing inclusion in the source pairs.

</details>

<details>
<summary>Hint</summary>

Take two traces and two return values, and swap their pairing.

</details>

<details>
<summary>Solution</summary>

Let source behaviors be {([4], 0), ([7], 1)} and target behaviors {([4], 1), ([7], 0)}. Both trace sets are { [4], [7] }, and both return sets are {0, 1}, so the faulty check accepts. But source behavior ([4], 1) is absent. Separate comparisons lose the pairing of a trace with its returned value and thus cannot establish refinement on pair observations.

</details>

<a id="6-lean-증명-1"></a>

## 6. Lean Proof · ★1

<details>
<summary>Question</summary>

In Lean, prove that executing `push 4; push 9; sub` in any environment and from any concrete initial stack pushes a single 0 onto that stack.

```lean
-- theorem exercise6 : ∀ (ρ : PLDeep.TB3.Env) (s : PLDeep.TB3.Stack), PLDeep.TB5.run ρ [.push 4, .push 9, .sub] s = some (0 :: s)
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Closed subtraction and execution reduce by definitional computation.

</details>

<details>
<summary>Solution</summary>

The stack after the two pushes is 9 :: 4 :: s. `sub` subtracts 9 from 4 to get 0 :: s, and the empty code returns that stack successfully. Since neither the environment nor the initial stack contents need to be inspected, close with `rfl`.

The verified proof is `exercise6` in [lean/PLDeep/Workbook/TB5.lean](../lean/PLDeep/Workbook/TB5.lean).

</details>

<a id="7-lean-증명-2"></a>

## 7. Lean Proof · ★2

<details>
<summary>Question</summary>

Prove in Lean that any two target codes accepted for the same source have equal results when run from empty stacks in every common environment.

```lean
-- theorem exercise7 : ∀ (e : PLDeep.TB3.Expr) (c d : List PLDeep.TB3.Instr) (ρ : PLDeep.TB3.Env), PLDeep.TB5.validate e c = true → PLDeep.TB5.validate e d = true → PLDeep.TB5.run ρ c [] = PLDeep.TB5.run ρ d []
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Apply `PLDeep.TB5.checked` to both acceptance premises.

</details>

<details>
<summary>Solution</summary>

Soundness equates both codes’ results with the same successful stack `some [PLDeep.TB3.eval ρ e]`. Compose the first equality with the reversal of the second to obtain equality between the executions.

The verified proof is `exercise7` in [lean/PLDeep/Workbook/TB5.lean](../lean/PLDeep/Workbook/TB5.lean).

</details>

<a id="8-lean-증명-3"></a>

## 8. Lean Proof · ★3

<details>
<summary>Question</summary>

Suppose symbolic execution of two codes agrees from a common initial symbolic stack. Prove in Lean that concretizing the stack and running both codes gives equal results in every environment. Include the case where both symbolic executions fail.

```lean
-- theorem exercise8 : ∀ (ρ : PLDeep.TB3.Env) (c d : List PLDeep.TB3.Instr) (s : List PLDeep.TB3.Expr), PLDeep.TB5.symbolic c s = PLDeep.TB5.symbolic d s → PLDeep.TB5.run ρ c (List.map (PLDeep.TB3.eval ρ) s) = PLDeep.TB5.run ρ d (List.map (PLDeep.TB3.eval ρ) s)
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Use `PLDeep.TB5.symbolicSound` to rewrite both sides as concretizations of symbolic results, then apply the given equality.

</details>

<details>
<summary>Solution</summary>

By soundness, concrete execution agrees with mapping evaluation over its symbolic result. This map applies to all of `Option`, preserving failure. Use the premise to equate the two symbolic results, then apply the second soundness equation in reverse.

The verified proof is `exercise8` in [lean/PLDeep/Workbook/TB5.lean](../lean/PLDeep/Workbook/TB5.lean).

</details>
