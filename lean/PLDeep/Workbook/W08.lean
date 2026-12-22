import PLDeep.W08

namespace Extra_W08

theorem exercise6 :
  PLDeep.W08.code (.inc 1) = PLDeep.W08.code (.dec 1) + 4 :=
  by
    rfl

theorem exercise7 :
  ∀ a b c : Nat, PLDeep.W07.Run (.seq PLDeep.W08.restore PLDeep.W08.restore) (PLDeep.W08.regs a b c) (PLDeep.W08.regs (a + c) b 0) :=
  by
    intro a b c
    exact PLDeep.W07.Run.seq (PLDeep.W08.restore_runs a b c) (PLDeep.W07.Run.loopZero rfl)

theorem exercise8 :
  ¬ ∃ tester : PLDeep.W07.Cmd, (∀ p : PLDeep.W07.Cmd, ∃ r, PLDeep.W07.Run tester (PLDeep.W07.initial (PLDeep.W08.code p)) r) ∧ (∀ p : PLDeep.W07.Cmd, PLDeep.W07.Halts p (PLDeep.W08.code p) ↔ ∃ r, PLDeep.W07.Run tester (PLDeep.W07.initial (PLDeep.W08.code p)) r ∧ r.flag = false) :=
  by
    intro ⟨tester, total, spec⟩
    apply PLDeep.W08.noDiagonalDecider
    refine ⟨.seq tester (.branch (.set false) (.set true)), ?_⟩
    intro p
    obtain ⟨r, run⟩ := total p
    cases h : r.flag with
    | false =>
        refine ⟨_, .seq run (.branchFalse h .set), ?_⟩
        exact ⟨fun _ => (spec p).mpr ⟨r, run, h⟩, fun _ => rfl⟩
    | true =>
        refine ⟨_, .seq run (.branchTrue h .set), ?_⟩
        constructor
        · intro bad
          cases bad
        · intro halt
          obtain ⟨q, qr, qf⟩ := (spec p).mp halt
          cases PLDeep.W07.runDeterministic qr run
          simp [h] at qf

end Extra_W08
