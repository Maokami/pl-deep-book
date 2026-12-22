import PLDeep.M4_5

namespace Extra_M4_5

theorem exercise6 :
  ∀ (k : PLDeep.M4_5.Kont) (v : PLDeep.M4_2.Value), PLDeep.M4_5.Answers (.eval .unit [] k) v ↔ PLDeep.M4_5.Finish k .unit v :=
  by
    intro k v
    constructor
    · intro h
      obtain ⟨w, he, hk⟩ := h
      cases he
      exact hk
    · intro hk
      exact ⟨PLDeep.M4_2.Value.unit, PLDeep.M4_2.Eval.unit, hk⟩

theorem exercise7 :
  ∀ (a : PLDeep.M4_2.Term) (ρ : PLDeep.M4_2.Env) (k : PLDeep.M4_5.Kont) (v : PLDeep.M4_2.Value), ¬ PLDeep.M4_5.Run (.ret .unit (.arg a ρ k)) (.ret v .done) :=
  by
    intro a ρ k v hr
    have h : PLDeep.M4_5.Answers (.ret v .done) v := PLDeep.M4_5.Finish.done
    have hk : PLDeep.M4_5.Finish (.arg a ρ k) .unit v := PLDeep.M4_5.run_back hr h
    cases hk

theorem exercise8 :
  ∀ {k : PLDeep.M4_5.Kont} {w v : PLDeep.M4_2.Value}, PLDeep.M4_5.Finish k w v → PLDeep.M4_5.Run (.ret w k) (.ret v .done) :=
  by
    intro k w v h
    induction h with
    | done => exact PLDeep.M4_5.Run.refl
    | arg ea eb rest ih =>
      exact PLDeep.M4_5.Run.step PLDeep.M4_5.Step.arg
        (PLDeep.M4_5.Run.trans (PLDeep.M4_5.eval_to_run ea _)
          (PLDeep.M4_5.Run.step PLDeep.M4_5.Step.call
            (PLDeep.M4_5.Run.trans (PLDeep.M4_5.eval_to_run eb _) ih)))
    | call eb rest ih =>
      exact PLDeep.M4_5.Run.step PLDeep.M4_5.Step.call
        (PLDeep.M4_5.Run.trans (PLDeep.M4_5.eval_to_run eb _) ih)

end Extra_M4_5
