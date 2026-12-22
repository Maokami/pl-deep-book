import PLDeep.M6_3

namespace Extra_M6_3

theorem exercise6 :
  ∀ (σ : Type) (t : σ), PLDeep.M6_3.stateBind (PLDeep.M6_3.put t) (fun _ => PLDeep.M6_3.get) = (fun _ : σ => (t, t)) :=
  by
    intro σ t
    rfl

theorem exercise7 :
  ∀ (ε α β : Type) (m : PLDeep.M6_3.Except ε α) (k l : α → PLDeep.M6_3.Except ε β), (∀ a, k a = l a) → PLDeep.M6_3.exceptBind m k = PLDeep.M6_3.exceptBind m l :=
  by
    intro ε α β m k l h
    cases m with
    | inl e => rfl
    | inr a => exact h a

theorem exercise8 :
  ∀ (σ α : Type) (m : PLDeep.M6_3.State σ α) (t : σ), PLDeep.M6_3.stateBind m (fun a => PLDeep.M6_3.stateBind (PLDeep.M6_3.put t) (fun _ => PLDeep.M6_3.statePure a)) = (fun s : σ => ((m s).1, t)) :=
  by
    intro σ α m t
    funext s
    unfold PLDeep.M6_3.stateBind
    cases m s
    rfl

end Extra_M6_3
