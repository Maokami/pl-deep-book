<!-- source-sha256: 37ecf432122beaa72f24e4d414e4fb0a903799d008880d026eaf3faf4f3d0602 -->
<a id="tb-1-고급-논리적-관계-추가-연습"></a>

# TB-1 Advanced Logical Relations · Additional Exercises

[Main chapter TB-1](../content/tb-1.md)

<a id="1-손-계산유도-2"></a>

## 1. Hand Calculation and Derivation · ★2

<details>
<summary>Question</summary>

In the sequence p >>= f, the first computation p returns a in exactly 3 steps. The continuation terminates in zero steps if a=0 and in 2 steps otherwise. The final value is 9 in both cases, and moving across the bind costs 1 step. The whole right computation returns 8 after exactly 10 steps. For each case on a, find the first index where the finite observation relation fails in each direction.

</details>

<details>
<summary>Hint</summary>

Apply the strict step bound only to the termination length of the computation on the left.

</details>

<details>
<summary>Solution</summary>

The termination length of p >>= f is 3+1+0=4 for a=0 and 3+1+2=6 for a≠0. In both cases the right does not return 9, so the relation first fails at indices 5 and 7 respectively, when those terminations first enter the test. At all smaller indices the only left termination is outside the bound. In the reverse direction the ten-step return of 8 is the first observation to test. Since p >>= f never returns 8, both cases first fail at index 11.

</details>

<a id="2-손-계산유도-3"></a>

## 2. Hand Calculation and Derivation · ★3

<details>
<summary>Question</summary>

Let the value type be S=μX.(Nat×X). The folded-value condition of V₀ is always true and that of Vₙ₊₁ requires equality of the head natural numbers and Vₙ of the tails. Two infinite streams agree on their first d heads and differ at the next. Derive the exact condition for the pair to lie in Vₙ by induction on d.

</details>

<details>
<summary>Hint</summary>

At d=0 all positive indices fail. For d+1 and a positive index, remove one head.

</details>

<details>
<summary>Solution</summary>

The condition is n≤d. For d=0, V₀ holds by definition while every positive index requires equality of the first heads and fails. For agreement on the first d+1 heads, the case n=0 is true by definition and 0≤d+1. If n=m+1, the first heads agree, leaving Vₘ of the tails. The tails agree for exactly the first d heads, so by induction Vₘ is equivalent to m≤d. This is equivalent to m+1≤d+1, giving the claim for all n.

</details>

<a id="3-손-계산유도-2"></a>

## 3. Hand Calculation and Derivation · ★2

<details>
<summary>Question</summary>

Suppose a world is a partial one-to-one correspondence of addresses requiring H_L(a)=H_R(b) for every registered pair (a,b). From two satisfying heaps, choose a registered pair (a,b) and write x and y to the cells respectively. Find the necessary and sufficient condition for the updated heaps to satisfy the same world.

</details>

<details>
<summary>Hint</summary>

Separate the chosen pair from the others and use the partial one-to-one condition on both addresses.

</details>

<details>
<summary>Solution</summary>

The condition is x=y. If the world remains satisfied, the equality required for registered (a,b) gives x=y. Conversely, if x=y, the chosen pair satisfies its requirement. Every other registered pair (c,d) has c≠a and d≠b by the partial one-to-one condition, so neither of those cells changed and its prior equality still holds. All registered pairs therefore satisfy the same world.

</details>

<a id="4-반례-찾기-2"></a>

## 4. Find a Counterexample · ★2

<details>
<summary>Question</summary>

Refute “If Eₙ(l,r) holds at every n, applying the same finite timeout to both sides preserves the relation at every index.” Timeout T returns its argument’s value at zero steps if the argument returns in zero steps, and otherwise returns default 0 at zero steps.

</details>

<details>
<summary>Hint</summary>

Choose computations with the same return value but differing by one initial delay.

</details>

<details>
<summary>Solution</summary>

Let l=done 1 and r=tick(done 1). The sole termination observation of l is 1 in zero steps. At every index that includes it, r’s one-step termination is a witness, so Eₙ(l,r) holds for every n. But T(l) immediately returns 1, and T(r), seeing no zero-step return, immediately returns 0. At index 1 the zero-step observation of T(l) has no matching return of 1 in T(r). Thus the claim fails.

</details>

<a id="5-반례-찾기-3"></a>

## 5. Find a Counterexample · ★3

<details>
<summary>Question</summary>

A world is a partial one-to-one correspondence of natural-number addresses, and function inputs and outputs are related by the world’s address pairs. Refute the claim that checking relatedness of outputs for all related inputs in the current world guarantees the same property in every extension. Require the initial world to be nonempty and both functions total with no heap updates. Each may return only its input address or an existing address that it captured.

</details>

<details>
<summary>Hint</summary>

Use an identity and a constant function that the initial world cannot distinguish.

</details>

<details>
<summary>Solution</summary>

Let W={(2,7)}. The left function returns its input and the right always returns captured address 7. Both terminate on all inputs without changing the heap. The only related input pair at W is (2,7), with output pair (2,7), passing the current test. Extend to W'={(2,7),(5,3)}, still a partial one-to-one correspondence. The newly related inputs (5,3) yield (5,7), which is absent from W'. Thus the property fails in an extended world.

</details>

<a id="6-lean-증명-1"></a>

## 6. Lean Proof · ★1

<details>
<summary>Question</summary>

Prove in Lean that adding a single delay only to the right computation preserves approximation at the same index.

```lean
-- theorem exercise6 : ∀ {n : Nat} {l r : PLDeep.TB1.Delay}, PLDeep.TB1.Approx n l r → PLDeep.TB1.Approx n l (PLDeep.TB1.Delay.tick r)
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Add 1 only to the right termination witness’s length.

</details>

<details>
<summary>Solution</summary>

Give an arbitrary left observation to the existing approximation and obtain a right return in j steps. Apply the delay constructor once to that right return proof to get a return of the same value in j+1 steps. The left observation stays unchanged, so the index needs no adjustment.

The verified proof is `exercise6` in [lean/PLDeep/Workbook/TB1.lean](../lean/PLDeep/Workbook/TB1.lean).

</details>

<a id="7-lean-증명-2"></a>

## 7. Lean Proof · ★2

<details>
<summary>Question</summary>

Prove in Lean that removing a single left delay and decreasing the index by 1 preserves the approximation. Keep the right computation unchanged.

```lean
-- theorem exercise7 : ∀ {n : Nat} {l r : PLDeep.TB1.Delay}, PLDeep.TB1.Approx (n + 1) (PLDeep.TB1.Delay.tick l) r → PLDeep.TB1.Approx n l r
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Wrap the inner return proof in the delay constructor and pass it to the premise.

</details>

<details>
<summary>Solution</summary>

Take an inner return in k steps with k<n. Adding the delay gives the same value in k+1 steps with k+1<n+1. Pass this observation to the given approximation to get the required right witness.

The verified proof is `exercise7` in [lean/PLDeep/Workbook/TB1.lean](../lean/PLDeep/Workbook/TB1.lean).

</details>

<a id="8-lean-증명-3"></a>

## 8. Lean Proof · ★3

<details>
<summary>Question</summary>

Assume Eₙ(l,m), Eₙ(m,r), and that every termination length of m is less than n. In Lean prove Eₙ(l,r) at the same index.

```lean
-- theorem exercise8 : ∀ {n : Nat} {l m r : PLDeep.TB1.Delay}, PLDeep.TB1.Approx n l m → PLDeep.TB1.Approx n m r → (∀ j v, PLDeep.TB1.Returns m j v → j < n) → PLDeep.TB1.Approx n l r
-- Proof exercise: supply a proof term for the theorem above.
```

</details>

<details>
<summary>Hint</summary>

Apply the additional premise to the first approximation’s middle witness before passing it to the second approximation.

</details>

<details>
<summary>Solution</summary>

Pass a return of l at k<n into the first approximation to get a j-step return of m. The additional premise bounds this witness by j<n. The second approximation gives a return of the same value by r for that observation.

The verified proof is `exercise8` in [lean/PLDeep/Workbook/TB1.lean](../lean/PLDeep/Workbook/TB1.lean).

</details>
