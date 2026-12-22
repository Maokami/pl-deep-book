import PLDeep.W07

namespace Extra_W07

theorem exercise6 :
  ∀ (s : PLDeep.W07.State) (i j value : Nat), j ≠ i → (PLDeep.W07.write s i value).reg j = s.reg j :=
  by
    intro s i j value h
    simp [PLDeep.W07.write, h]

theorem exercise7 :
  ∀ s : PLDeep.W07.State, PLDeep.W07.Run (.seq (.set true) (.branch (.inc 0) (.dec 0))) s (PLDeep.W07.write { s with flag := true } 0 (s.reg 0 + 1)) :=
  by
    intro s
    refine PLDeep.W07.Run.seq (u := { s with flag := true }) PLDeep.W07.Run.set ?_
    exact PLDeep.W07.Run.branchTrue rfl PLDeep.W07.Run.inc

theorem exercise8 :
  ∀ (p : PLDeep.W07.Cmd) (s a b : PLDeep.W07.State) (k l : Nat), PLDeep.W07.runFuel k p s = some a → PLDeep.W07.runFuel l p s = some b → a = b :=
  by
    intro p s a b k l hk hl
    exact PLDeep.W07.runDeterministic (PLDeep.W07.runFuel_sound hk) (PLDeep.W07.runFuel_sound hl)

end Extra_W07
