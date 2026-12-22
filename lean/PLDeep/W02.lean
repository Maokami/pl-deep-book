/-! # 귀납법의 여러 얼굴 -/

namespace PLDeep.W02

def triangular : Nat → Nat
  | 0 => 0
  | n + 1 => triangular n + (n + 1)

theorem twiceTriangular (n : Nat) : 2 * triangular n = n * (n + 1) := by
  induction n with
  | zero => rfl
  | succ n ih =>
      calc
        2 * triangular (n + 1) = 2 * triangular n + 2 * (n + 1) :=
          Nat.mul_add ..
        _ = n * (n + 1) + 2 * (n + 1) := by rw [ih]
        _ = (n + 1) * (n + 1 + 1) := by
          simp [Nat.add_mul, Nat.mul_add]
          omega

inductive Tree where
  | leaf
  | fork : Tree → Tree → Tree

def leaves : Tree → Nat
  | .leaf => 1
  | .fork l r => leaves l + leaves r

def forks : Tree → Nat
  | .leaf => 0
  | .fork l r => forks l + forks r + 1

theorem leaves_eq_forks_add_one (t : Tree) : leaves t = forks t + 1 := by
  induction t with
  | leaf => rfl
  | fork l r left right =>
      simp only [leaves, forks, left, right]
      omega

def collect : Tree → List Unit → List Unit
  | .leaf, acc => () :: acc
  | .fork l r, acc => collect l (collect r acc)

theorem collect_length (t : Tree) (acc : List Unit) :
    (collect t acc).length = leaves t + acc.length := by
  induction t generalizing acc with
  | leaf =>
      simp [collect, leaves, Nat.add_comm]
  | fork l r left right =>
      simp only [collect, leaves, left, right, Nat.add_assoc]

inductive Path (step : α → α → Prop) : α → α → Prop where
  | refl : Path step a a
  | cons : step a b → Path step b c → Path step a c

theorem pathAppend (first : Path step a b) (second : Path step b c) :
    Path step a c := by
  induction first with
  | refl => exact second
  | cons edge _ ih => exact .cons edge (ih second)

theorem pathInvariant {safe : α → Prop}
    (preserve : ∀ {a b}, step a b → safe a → safe b)
    (path : Path step a b) (start : safe a) : safe b := by
  induction path with
  | refl => exact start
  | cons edge _ ih => exact ih (preserve edge start)

def halveDepth (n : Nat) : Nat :=
  if n ≤ 1 then 0 else 1 + halveDepth (n / 2)
termination_by n
decreasing_by omega

theorem halveDepth_le (n : Nat) : halveDepth n ≤ n :=
  Nat.strongRecOn n fun n ih => by
    rw [halveDepth]
    split
    · exact Nat.zero_le n
    · have halfLt : n / 2 < n := by omega
      have bound := ih (n / 2) halfLt
      omega

end PLDeep.W02
