/-! # 동시성·메모리 모델·정보 흐름 -/

namespace PLDeep.M8_2

inductive Reach (step : α → α → Prop) (initial : α) : α → Prop where
  | start : Reach step initial initial
  | next : Reach step initial s → step s t → Reach step initial t

theorem invariant {step : α → α → Prop} {initial : α} {I : α → Prop}
    (base : I initial) (closed : ∀ {s t}, step s t → I s → I t)
    {s : α} (run : Reach step initial s) : I s := by
  induction run with
  | start => exact base
  | next _ h ih => exact closed h ih

inductive Owner where
  | free | left | right
  deriving DecidableEq

structure State where
  owner : Owner
  leftIn : Bool
  rightIn : Bool

def initial : State := ⟨.free, false, false⟩

inductive Step : State → State → Prop where
  | acquireLeft : Step ⟨.free, false, false⟩ ⟨.left, true, false⟩
  | acquireRight : Step ⟨.free, false, false⟩ ⟨.right, false, true⟩
  | releaseLeft : Step ⟨.left, true, false⟩ ⟨.free, false, false⟩
  | releaseRight : Step ⟨.right, false, true⟩ ⟨.free, false, false⟩
  | idle : Step s s

def Consistent (s : State) : Prop :=
  (s.leftIn = true ↔ s.owner = .left) ∧ (s.rightIn = true ↔ s.owner = .right)

theorem lockInvariant {s : State} (run : Reach Step initial s) : Consistent s := by
  apply invariant (by simp [Consistent, initial]) _ run
  intro a b h ih
  cases h
  · simp [Consistent]
  · simp [Consistent]
  · simp [Consistent]
  · simp [Consistent]
  · exact ih

theorem exclusive {s : State} (run : Reach Step initial s) :
    ¬ (s.leftIn = true ∧ s.rightIn = true) := by
  intro ⟨l, r⟩
  have h := lockInvariant run
  have impossible : Owner.left = Owner.right := (h.1.mp l).symm.trans (h.2.mp r)
  cases impossible

abbrev WeightedList (α : Type) := List (α × Nat)

def weight (p : WeightedList α) : Nat := (p.map Prod.snd).sum

def restrict (event : α → Bool) (p : WeightedList α) : WeightedList α :=
  p.filter fun (a, _) => event a

def coin : WeightedList Bool := [(false, 1), (true, 1)]

theorem coinConditioned : restrict id coin = [(true, 1)] ∧ weight coin = 2 :=
  ⟨rfl, rfl⟩

end PLDeep.M8_2
