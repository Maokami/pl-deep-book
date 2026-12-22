import PLDeep.M7_1

namespace Extra_M7_1

theorem exercise6 :
  ∀ (c : PLDeep.M7_1.Cmd) (P Q : PLDeep.M7_1.Assertion) (s : PLDeep.M7_1.Store), PLDeep.M7_1.wlp c (fun t => P t ∧ Q t) s ↔ (PLDeep.M7_1.wlp c P s ∧ PLDeep.M7_1.wlp c Q s) :=
  fun _c _P _Q _s => ⟨fun h => ⟨fun t run => (h t run).1, fun t run => (h t run).2⟩, fun h t run => ⟨h.1 t run, h.2 t run⟩⟩

theorem exercise7 :
  ∀ (c : PLDeep.M7_1.Cmd) (Q : PLDeep.M7_1.Assertion) (s : PLDeep.M7_1.Store), PLDeep.M7_1.wlp (PLDeep.M7_1.Cmd.seq c PLDeep.M7_1.Cmd.skip) Q s ↔ PLDeep.M7_1.wlp c Q s :=
  by
    intro c Q s
    constructor
    · intro h t run
      exact h t (PLDeep.M7_1.Eval.seq run PLDeep.M7_1.Eval.skip)
    · intro h t run
      cases run with
      | seq first last =>
        cases last
        exact h _ first

theorem exercise8 :
  ∀ (b : PLDeep.M7_1.Store → Bool) (c : PLDeep.M7_1.Cmd), PLDeep.M7_1.Valid (fun _ => True) (PLDeep.M7_1.Cmd.loop b c) (fun t => b t = false) :=
  by
    intro b c s t run hs
    have body : PLDeep.M7_1.Valid (fun u => True ∧ b u = true) c (fun _ => True) :=
      fun _ _ _ _ => True.intro
    exact (PLDeep.M7_1.loopSound (fun _ => True) b c body run hs).2

end Extra_M7_1
