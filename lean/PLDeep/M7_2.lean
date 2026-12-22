/-! # 분리 논리 -/

namespace PLDeep.M7_2

abbrev Heap := Nat → Option Nat
abbrev Assertion := Heap → Prop

def Disjoint (h k : Heap) : Prop :=
  ∀ x, h x = none ∨ k x = none

def merge (h k : Heap) : Heap := fun x => (h x).or (k x)

def sep (P Q : Assertion) : Assertion := fun h =>
  ∃ l r, Disjoint l r ∧ merge l r = h ∧ P l ∧ Q r

def cell (a v : Nat) : Heap := fun x => if x = a then some v else none
def points (a v : Nat) : Assertion := fun h => h = cell a v

def write (a v : Nat) (h : Heap) : Heap := fun x =>
  if x = a then some v else h x

theorem noAlias (a v w : Nat) (h : Heap) : ¬ sep (points a v) (points a w) h := by
  rintro ⟨l, r, disj, _, hl, hr⟩
  subst l
  subst r
  simpa [cell] using disj a

theorem writeFrame (a old new : Nat) (R : Assertion) {h : Heap}
    (pre : sep (points a old) R h) : sep (points a new) R (write a new h) := by
  obtain ⟨l, r, disj, join, hl, hr⟩ := pre
  subst l
  subst h
  refine ⟨cell a new, r, ?_, ?_, rfl, hr⟩
  · intro x
    by_cases hx : x = a
    · right
      simpa [cell, hx] using disj x
    · left
      simp [cell, hx]
  · funext x
    by_cases hx : x = a <;> simp [cell, merge, write, hx]

theorem frameRead (a old : Nat) (R : Assertion) {h : Heap}
    (pre : sep (points a old) R h) : h a = some old := by
  obtain ⟨l, r, _, join, hl, _⟩ := pre
  subst l
  subst h
  simp [cell, merge]

end PLDeep.M7_2
