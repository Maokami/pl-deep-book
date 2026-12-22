import PLDeep.TB2

namespace Extra_TB2

theorem exercise6 :
  ∀ (t : List Nat) (k₁ k₂ : Nat → PLDeep.TB2.Observation), PLDeep.TB2.bindObs (t, none) k₁ = PLDeep.TB2.bindObs (t, none) k₂ :=
  by
    intro t k₁ k₂
    rfl

theorem exercise7 :
  ∀ (p : PLDeep.TB2.Prog) (o₁ o₂ : PLDeep.TB2.Observation), PLDeep.TB2.Eval p o₁ → PLDeep.TB2.Eval p o₂ → o₁ = o₂ :=
  by
    intro p o₁ o₂ h₁ h₂
    exact Eq.trans (Eq.symm (PLDeep.TB2.sound h₁)) (PLDeep.TB2.sound h₂)

theorem exercise8 :
  ∀ (a : Nat) (p : PLDeep.TB2.Prog) (t : List Nat) (r : Option Nat), PLDeep.TB2.Eval (PLDeep.TB2.Prog.emit a p) (a :: t, r) → PLDeep.TB2.Eval p (t, r) :=
  by
    intro a p t r h
    cases h with
    | emit hp => exact hp

end Extra_TB2
