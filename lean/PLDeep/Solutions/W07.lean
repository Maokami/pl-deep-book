import PLDeep.W07

namespace PLDeep.Solutions.W07

open PLDeep.W07

theorem countdown_one : Run countdown (initial 1) (write (initial 1) 0 0) :=
  .loopStep (by decide) .dec (.loopZero rfl)

theorem insufficientFuel : runFuel 2 countdown (initial 2) = none :=
  rfl

theorem spin_one_not_halt : ¬ Halts spin 1 := by
  intro ⟨_, run⟩
  have zero : 1 = 0 := spin_only_at_zero run
  cases zero

theorem branchInitial : runFuel 2 (.branch (.inc 0) (.dec 0)) (initial 1) =
    some (write (initial 1) 0 0) :=
  rfl

theorem countdown_flag_preserved (flag : Bool)
    (run : Run countdown { initial 2 with flag := flag } result) : result.flag = flag := by
  have concrete : Run countdown { initial 2 with flag := flag } { write (write (initial 2) 0 1) 0 0 with flag := flag } :=
    runFuel_sound (fuel := 3) rfl
  rw [runDeterministic run concrete]

end PLDeep.Solutions.W07
