import PLDeep.M3_6

namespace Extra_M3_6

theorem exercise6 :
  ∀ (a₁ a₂ b₁ b₂ l r : PLDeep.M3_6.Ty), PLDeep.M3_6.Sub (.prod (.arr a₁ b₁) l) (.prod (.arr a₂ b₂) r) → PLDeep.M3_6.Sub a₂ a₁ :=
  by
    intro a₁ a₂ b₁ b₂ l r h
    cases h with
    | prod hf _ =>
        cases hf with
        | arr hd _ => exact hd

theorem exercise7 :
  PLDeep.M3_6.kindOf [] (.all (.arr .star .star) (.all .star (.fnTy (.var 0) (.app (.var 1) (.var 0))))) = some .star :=
  by
    rfl

theorem exercise8 :
  ∀ (c : PLDeep.M3_6.Counter), c.step c.initial = c.initial → PLDeep.M3_6.runTwo c = c.observe c.initial :=
  by
    intro c h
    unfold PLDeep.M3_6.runTwo
    rw [h, h]

end Extra_M3_6
