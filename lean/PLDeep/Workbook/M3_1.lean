import PLDeep.M3_1

namespace Extra_M3_1

theorem exercise6 :
  ∀ {t u : PLDeep.M2_1.Tm}, PLDeep.M2_3.Value t → PLDeep.M2_3.Step t u → False :=
  by
    intro t u hv hs
    cases hv
    cases hs

theorem exercise7 :
  ∀ {Γ : List PLDeep.M3_1.Ty} {a b c : PLDeep.M3_1.Ty} {t : PLDeep.M2_1.Tm}, PLDeep.M3_1.HasType (a :: b :: Γ) t c → PLDeep.M3_1.HasType (b :: a :: Γ) (PLDeep.M2_2.rename (fun i : Nat => match i with | 0 => 1 | 1 => 0 | n + 2 => n + 2) t) c :=
  by
    intro Γ a b c t ht
    apply PLDeep.M3_1.renameTyped ht
    intro i d hi
    cases i with
    | zero => exact hi
    | succ j =>
        cases j with
        | zero => exact hi
        | succ k => exact hi

theorem exercise8 :
  ∀ {f x : PLDeep.M2_1.Tm} {b : PLDeep.M3_1.Ty}, PLDeep.M3_1.HasType [] (PLDeep.M2_1.Tm.app f x) b → (PLDeep.M2_3.Value f → False) → ∃ g : PLDeep.M2_1.Tm, PLDeep.M2_3.Step f g ∧ PLDeep.M2_3.Step (PLDeep.M2_1.Tm.app f x) (PLDeep.M2_1.Tm.app g x) ∧ PLDeep.M3_1.HasType [] (PLDeep.M2_1.Tm.app g x) b :=
  by
    intro f x b ht hn
    cases ht with
    | app hf hx =>
        cases PLDeep.M3_1.progress hf with
        | inl hv => exact False.elim (hn hv)
        | inr he =>
            cases he with
            | intro g hs =>
                exact ⟨g, hs, PLDeep.M2_3.Step.left hs, PLDeep.M3_1.HasType.app (PLDeep.M3_1.preservation hs hf) hx⟩

end Extra_M3_1
