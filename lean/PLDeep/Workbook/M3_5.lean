import PLDeep.M3_5

namespace Extra_M3_5

theorem exercise6 :
  PLDeep.M3_5.check [] (.lam (.lam (.fromSyn (.var 1)))) (.arr .base (.arr (.arr .base .base) .base)) = true :=
  rfl

theorem exercise7 :
  ∀ (Γ : List PLDeep.M3_5.Ty) (a : PLDeep.M3_5.Ty), PLDeep.M3_5.synth (a :: Γ) (.ann (.fromSyn (.var 0)) a) = some a :=
  by
    intro Γ a
    simp [PLDeep.M3_5.synth, PLDeep.M3_5.check]

theorem exercise8 :
  ∀ (Γ : List PLDeep.M3_5.Ty) (f : PLDeep.M3_5.Syn) (x : PLDeep.M3_5.Chk) (a b : PLDeep.M3_5.Ty), PLDeep.M3_5.synth Γ f = some (.arr a b) → PLDeep.M3_5.check Γ x a = true → PLDeep.M3_5.HasType Γ (.app (PLDeep.M3_5.Syn.erase f) (PLDeep.M3_5.Chk.erase x)) b :=
  by
    intro Γ f x a b hf hx
    exact PLDeep.M3_5.HasType.app (PLDeep.M3_5.synthSound Γ f (.arr a b) hf) (PLDeep.M3_5.checkSound Γ x a hx)

end Extra_M3_5
