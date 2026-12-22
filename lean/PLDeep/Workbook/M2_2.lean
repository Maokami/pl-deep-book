import PLDeep.M2_2

namespace Extra_M2_2

theorem exercise6 :
  ∀ (ρ : Nat → Nat) (i : Nat), PLDeep.M2_2.liftRen (PLDeep.M2_2.liftRen ρ) 0 = 0 ∧ PLDeep.M2_2.liftRen (PLDeep.M2_2.liftRen ρ) 1 = 1 ∧ PLDeep.M2_2.liftRen (PLDeep.M2_2.liftRen ρ) (i + 2) = ρ i + 2 :=
  fun _ρ _i => ⟨rfl, rfl, rfl⟩

theorem exercise7 :
  ∀ (t a : PLDeep.M2_1.Tm), PLDeep.M2_2.plug (PLDeep.M2_2.rename Nat.succ t) a = t :=
  by
    intro t a
    unfold PLDeep.M2_2.plug
    rw [PLDeep.M2_2.substRename]
    exact PLDeep.M2_2.substId t

theorem exercise8 :
  ∀ (t : PLDeep.M2_1.Tm) (ρ τ : Nat → Nat), (∀ i : Nat, ρ i = τ i) → PLDeep.M2_2.rename ρ t = PLDeep.M2_2.rename τ t :=
  by
    intro t
    induction t with
    | bound i =>
        intro ρ τ h
        exact congrArg PLDeep.M2_1.Tm.bound (h i)
    | free x =>
        intro ρ τ h
        rfl
    | lam b ih =>
        intro ρ τ h
        apply congrArg PLDeep.M2_1.Tm.lam
        apply ih
        intro i
        cases i with
        | zero => rfl
        | succ j => exact congrArg Nat.succ (h j)
    | app f a ihf iha =>
        intro ρ τ h
        change PLDeep.M2_1.Tm.app (PLDeep.M2_2.rename ρ f) (PLDeep.M2_2.rename ρ a) = PLDeep.M2_1.Tm.app (PLDeep.M2_2.rename τ f) (PLDeep.M2_2.rename τ a)
        rw [ihf ρ τ h, iha ρ τ h]

end Extra_M2_2
