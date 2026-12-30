<!-- source-sha256: 0389060cb6fda90a311655f227bcd2368db36e8492d29969f689465190d03bbf -->
<a id="tb-6-연구-프로젝트-작은-검증-컴파일러-추가-연습"></a>

# TB-6 Research Project: A Small Verified Compiler · Additional Exercises

[Main chapter TB-6](../content/tb-6.md)

<a id="1-손-계산유도-2"></a>

## 1. Hand Calculation and Derivation · ★2

<details>
<summary>Question</summary>

For arbitrary instruction list k, count push and load as +1 and sub as −1, and let dᵢ be the cumulative change just before instruction i. Express the minimum initial stack height needed for successful execution using dᵢ, and apply the formula to `sub; push 2; sub; sub`.

</details>

<details>
<summary>Hint</summary>

The height before sub must be at least 2. Include 0 in the maximum’s candidates to handle empty code.

</details>

<details>
<summary>Solution</summary>

The minimum height is H = max({0} ∪ {2−dᵢ : instruction i is sub}). If the run succeeds at height h, then the height just before each instruction is h+dᵢ, and every sub requires h≥2−dᵢ. Conversely, if h≥H, induct on the prefix length to show the run proceeds. Push and load are always possible. At any sub, the height changes to date give h+dᵢ≥2. In the given code the changes just before the three sub instructions are 0, 0, and −1. Thus H=max(0,2,2,3)=3.

</details>

<a id="2-손-계산유도-3"></a>

## 2. Hand Calculation and Derivation · ★3

<details>
<summary>Question</summary>

Choose the maximal subtrees of expression e containing only literal leaves and no variable leaves. Maximal means there is no larger ancestor subtree with the same property. If b(T) counts difference nodes in each subtree T, find and prove the number of instructions removed by constant folding.

</details>

<details>
<summary>Hint</summary>

First show that a subtree normalizes to a literal exactly when it has no variable leaves.

</details>

<details>
<summary>Solution</summary>

Normalizing to a literal is equivalent to having no variable leaves. This follows by definition for literals and variables. For a difference, the whole folds to a literal exactly when both operands normalize to literals, giving the structural induction step. The disjoint maximal subtrees therefore each become one literal, and nodes outside them remain. A binary tree with b difference nodes has b+1 leaves. Each leaf and difference node contributes one instruction, so T originally produces 2b(T)+1 instructions and afterward one instruction. The total reduction is 2·Σ_T b(T), with a single literal subtree contributing 0.

</details>

<a id="3-손-계산유도-2"></a>

## 3. Hand Calculation and Derivation · ★2

<details>
<summary>Question</summary>

In environment ρ, consider a function that propagates failure of k₁ unchanged and runs k₂ on stack t if k₁ succeeds with t. Prove by induction on the length of k₁ that this function’s result equals runρ(k₁ ++ k₂, s).

</details>

<details>
<summary>Hint</summary>

Distinguish a first instruction that updates the stack from one that fails immediately.

</details>

<details>
<summary>Solution</summary>

Keep the initial stack and k₂ arbitrary. If k₁ is empty, the first run returns s unchanged and the concatenated code is k₂, so the results agree. If k₁ begins with instruction i and tail p, both sides first run i on s. If it fails, both fail immediately. If it produces new stack s′, concatenated execution becomes runρ(p ++ k₂, s′). Separate execution runs p from s′, then propagates failure or runs k₂ according to the result. Apply the induction hypothesis for arbitrary stacks to s′ to identify their results. Push and load always succeed, and sub fails only with stack height less than 2, so these cases cover every instruction.

</details>

<a id="4-반례-찾기-2"></a>

## 4. Find a Counterexample · ★2

<details>
<summary>Question</summary>

Refute “If a candidate pushes one copy of the original expression’s value and preserves the existing stack for all environments and initial stacks, the validator accepts it.” Use only the basic instructions.

</details>

<details>
<summary>Hint</summary>

Find a difference that always gives the same natural number but is not eliminated by constant folding alone.

</details>

<details>
<summary>Solution</summary>

Take literal 0 as the source and `load 0; load 0; sub` as the candidate. If variable 0 has value a in the environment, the code pushes a twice and then pushes a−a=0, so it meets the specification at every environment and initial stack. But from empty symbolic stack the result is `[var(0)−var(0)]`. Neither operand is a literal, so symbolic subtraction does not fold. This result differs structurally from the stack containing only literal 0, the source normal form, and the validator rejects it.

</details>

<a id="5-반례-찾기-1"></a>

## 5. Find a Counterexample · ★1

<details>
<summary>Question</summary>

A program run from an empty stack gets stuck and fails. Refute “Appending instructions to the end of the code, without deleting instructions, can always repair the failure.” Minimize the length of the original code.

</details>

<details>
<summary>Hint</summary>

Appended instructions leave the first instruction’s input stack unchanged.

</details>

<details>
<summary>Solution</summary>

Take `[sub]` as the original code. With any suffix the first instruction is still sub on an empty stack, so it fails immediately. Code of length zero succeeds and returns the empty stack, so it does not satisfy the failure premise. Length 1 is minimal.

</details>

<a id="6-lean-증명-1"></a>

## 6. Lean Proof · ★1

<details>
<summary>Question</summary>

In Lean, prove that executing sub with left operand 0 and arbitrary right operand x runs the remaining code on a stack with 0 at the top.

```lean
-- theorem exercise6 : ∀ (ρ : PLDeep.TB3.Env) (x : Nat) (k : List PLDeep.TB3.Instr) (s : PLDeep.TB3.Stack), PLDeep.TB5.run ρ (PLDeep.TB3.Instr.sub :: k) (x :: 0 :: s) = PLDeep.TB5.run ρ k (0 :: s)
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Simplify the execution function’s first step and natural-number difference 0−x.

</details>

<details>
<summary>Solution</summary>

The stack’s top x is the right operand, so sub gives 0−x. Unfold the relevant rule of `run` and use `Nat.zero_sub` to replace that value with 0, equating the two execution expressions.

The verified proof is `exercise6` in [lean/PLDeep/Workbook/TB6.lean](../lean/PLDeep/Workbook/TB6.lean).

</details>

<a id="7-lean-증명-2"></a>

## 7. Lean Proof · ★2

<details>
<summary>Question</summary>

Execute the compiled results of two expressions in sequence, without forming a difference, then execute arbitrary continuation k. Prove in Lean that this equals running k with the right and left expression values on the stack in that order from the top.

```lean
-- theorem exercise7 : ∀ (ρ : PLDeep.TB3.Env) (l r : PLDeep.TB3.Expr) (k : List PLDeep.TB3.Instr) (s : PLDeep.TB3.Stack), PLDeep.TB5.run ρ (PLDeep.TB3.compile l ++ (PLDeep.TB3.compile r ++ k)) s = PLDeep.TB5.run ρ k (PLDeep.TB3.eval ρ r :: PLDeep.TB3.eval ρ l :: s)
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Keeping the parentheses as stated lets you apply `compileSuffix` twice.

</details>

<details>
<summary>Solution</summary>

In the first application take everything after the left code as continuation. This leaves execution of the right code and k on a stack containing the left value. In the second application use just k as continuation, placing the right value over the left value.

The verified proof is `exercise7` in [lean/PLDeep/Workbook/TB6.lean](../lean/PLDeep/Workbook/TB6.lean).

</details>

<a id="8-lean-증명-3"></a>

## 8. Lean Proof · ★3

<details>
<summary>Question</summary>

Two finite target paths start at the same state a and both reach empty code. Prove in Lean that the final stacks t and u agree. Use the theorem connecting the execution function and paths instead of one-step determinism.

```lean
-- theorem exercise8 : ∀ (ρ : PLDeep.TB3.Env) (a : List PLDeep.TB3.Instr × PLDeep.TB3.Stack) (t u : PLDeep.TB3.Stack), PLDeep.TB3.Star (PLDeep.TB3.Target ρ) a ([], t) → PLDeep.TB3.Star (PLDeep.TB3.Target ρ) a ([], u) → t = u
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Compose the execution equalities from both paths, then apply injectivity of `Option.some`.

</details>

<details>
<summary>Solution</summary>

Apply `targetRunPath` to both paths. The common starting state’s execution gives `some t` and `some u`, respectively. Reverse the first equality and compose with the second to get `some t = some u`. Injectivity of the constructor yields t=u.

The verified proof is `exercise8` in [lean/PLDeep/Workbook/TB6.lean](../lean/PLDeep/Workbook/TB6.lean).

</details>
