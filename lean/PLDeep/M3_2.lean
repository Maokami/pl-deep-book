/-! # 대수적 데이터 타입과 재귀 타입 -/
namespace PLDeep.M3_2

inductive Choice (A B : Type) where
  | left : A → Choice A B
  | right : B → Choice A B

def choose (left : A → C) (right : B → C) : Choice A B → C
  | .left a => left a
  | .right b => right b

inductive NList where
  | nil : NList
  | cons : Nat → NList → NList
  deriving Repr

abbrev Layer (X : Type) := Choice Unit (Nat × X)

def roll : Layer NList → NList
  | .left _ => .nil
  | .right (n, rest) => .cons n rest

def unroll : NList → Layer NList
  | .nil => .left ()
  | .cons n rest => .right (n, rest)

theorem unrollRoll (x : Layer NList) : unroll (roll x) = x := by
  cases x with
  | left u => cases u; rfl
  | right p => cases p; rfl

theorem rollUnroll (x : NList) : roll (unroll x) = x := by
  cases x <;> rfl

def fold (empty : B) (step : Nat → B → B) : NList → B
  | .nil => empty
  | .cons n tail => step n (fold empty step tail)

theorem foldUnique (f : NList → B) (empty : B) (step : Nat → B → B)
    (h0 : f .nil = empty) (h1 : ∀ n tail, f (.cons n tail) = step n (f tail)) :
    ∀ xs, f xs = fold empty step xs := by
  intro xs
  induction xs with
  | nil => exact h0
  | cons n tail ih =>
    change f (.cons n tail) = step n (fold empty step tail)
    rw [h1, ih]

theorem sumList : fold 0 Nat.add (.cons 2 (.cons 3 .nil)) = 5 := rfl

end PLDeep.M3_2
