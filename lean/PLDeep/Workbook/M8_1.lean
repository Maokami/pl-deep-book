import PLDeep.M8_1

namespace Extra_M8_1

theorem exercise6 :
  ∀ (x : Nat) (t : PLDeep.M8_1.Ty) (Γ : PLDeep.M8_1.Context), PLDeep.M8_1.take x ((x, t) :: Γ) = some (t, Γ) :=
  by
    intro x t Γ
    simp [PLDeep.M8_1.take]

theorem exercise7 :
  ∀ {Γ : PLDeep.M8_1.Context} {e : PLDeep.M8_1.Expr} {a b : PLDeep.M8_1.Ty} {Δ Θ : PLDeep.M8_1.Context}, PLDeep.M8_1.Checks Γ e a Δ → PLDeep.M8_1.Checks Γ e b Θ → (a, Δ) = (b, Θ) :=
  by
    intro Γ e a b Δ Θ h₁ h₂
    have h := (PLDeep.M8_1.inferComplete h₁).symm.trans (PLDeep.M8_1.inferComplete h₂)
    exact Option.some.inj h

theorem exercise8 :
  ∀ {Γ Θ : PLDeep.M8_1.Context} {l r : PLDeep.M8_1.Expr} {a b : PLDeep.M8_1.Ty}, PLDeep.M8_1.Checks Γ l a Θ → PLDeep.M8_1.check r Θ = some b → PLDeep.M8_1.check (PLDeep.M8_1.Expr.pair l r) Γ = some (PLDeep.M8_1.Ty.tensor a b) :=
  by
    intro Γ Θ l r a b hl hr
    apply (PLDeep.M8_1.checkSpec (PLDeep.M8_1.Expr.pair l r) Γ (PLDeep.M8_1.Ty.tensor a b)).2
    exact PLDeep.M8_1.Checks.pair hl ((PLDeep.M8_1.checkSpec r Θ b).1 hr)

end Extra_M8_1
