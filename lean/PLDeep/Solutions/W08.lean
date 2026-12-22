import PLDeep.W08

namespace PLDeep.Solutions.W08

open PLDeep.W07 PLDeep.W08

theorem skipCode : code .skip = 16 :=
  rfl

theorem nextCode : code (.inc 0) = 40 :=
  rfl

theorem diverge_never_halts (input : Nat) : ¬ Halts diverge input := by
  intro ⟨_, run⟩
  exact diverge_no_run run

theorem diagonal_of_false (input : Nat) :
    Halts (diagonal (.set false)) input :=
  (diagonal_halts_iff (Run.set (s := initial input) (b := false))).mpr rfl

theorem diagonal_of_true (input : Nat) :
    ¬ Halts (diagonal (.set true)) input := by
  intro halt
  have conflict : true = false :=
    (diagonal_halts_iff (Run.set (s := initial input) (b := true))).mp halt
  cases conflict

theorem duplicateInput_three :
    Run duplicateInput (initial 3) (regs 3 3 0) :=
  duplicateInput_runs 3

end PLDeep.Solutions.W08
