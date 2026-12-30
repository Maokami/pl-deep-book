<!-- source-sha256: df0c359dac8ee06ca8729dd22e0eaea63be679ac747228576ba5813db63b40e0 -->
# First Lesson · Applying a Function Twice

Spend about an hour distinguishing types, relations between representations, and observations in one application expression. Work each example out by hand, then check [Twice.lean](../lean/PLDeep/Labs/Twice.lean).

## 1. Read the Application

In `λ f. λ x. f (f x)`, assume `x : X`. The inner application gives `f : X → Y`. The outer application uses the same `f` on an input of type `Y`, so it requires `X = Y`. Try `Nat.succ` and 0 and compute the result by hand.

<details>
<summary>What if the function tests its input?</summary>

The first application of a `Nat → Bool` function returns a Bool. Its input type is still Nat, so the second application is ill typed. Connect this observation to [type safety](../content/m3-1.md) and [type inference](../content/m3-4.md).

</details>

## 2. Change the Representation

Encode the natural number n as 2n+1. Adding 1 in the original representation corresponds to adding 2 in the new representation. Check that the same relation holds after both applications. [Representation independence](../content/m4-3.md) generalizes this idea.

## 3. Change the Observation

Suppose each negation of a boolean adds a line to a log. Compute both the boolean and the number of log entries after two negations. Whether the two operations may be removed depends on the observations allowed by [contextual equivalence](../content/m4-1.md).

## 4. Put the Length in the Type

Appending a value to a vector of length n produces a vector of length n+1. After doing this twice, the length is n+2. Write the length as 2+n and compare what Lean can compute directly. See [dependent functions and pairs](../content/m5-1.md) and [identity and transport](../content/m5-2.md).

## Check in Lean

```sh
cd lean
lake env lean PLDeep/Labs/Twice.lean
```

Change the number added by `inc2` to 1 and inspect the goal of `oneEnc`. Then change the innermost `var 0` in `twiceTerm` to `var 1` and trace which term is applied.
