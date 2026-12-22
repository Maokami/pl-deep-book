import PLDeep.TB4

namespace Extra_TB4

theorem exercise6 :
  ∀ (S : Type) (step : S → PLDeep.TB4.View S) (s : S) (v n : Nat), step s = PLDeep.TB4.View.ret v → PLDeep.TB4.observe step (n + 1) s = PLDeep.TB4.Prefix.ret v :=
  by
    intro S step s v n h
    simp [PLDeep.TB4.observe, h]

theorem exercise7 :
  ∀ (S T : Type) (f : S → PLDeep.TB4.View S) (g : T → PLDeep.TB4.View T) (s : S) (t : T), PLDeep.TB4.observe f 2 s = PLDeep.TB4.observe g 2 t → PLDeep.TB4.observe f 1 s = PLDeep.TB4.observe g 1 t :=
  by
    intro S T f g s t h
    have le : 1 ≤ 2 := by decide
    calc
      PLDeep.TB4.observe f 1 s = PLDeep.TB4.truncate 1 (PLDeep.TB4.observe f 2 s) :=
        (PLDeep.TB4.prefixCoherent f 1 2 le s).symm
      _ = PLDeep.TB4.truncate 1 (PLDeep.TB4.observe g 2 t) :=
        congrArg (PLDeep.TB4.truncate 1) h
      _ = PLDeep.TB4.observe g 1 t := PLDeep.TB4.prefixCoherent g 1 2 le t

theorem exercise8 :
  ∀ (n : Nat) (p : PLDeep.TB4.Prefix), PLDeep.TB4.truncate n (PLDeep.TB4.truncate n p) = PLDeep.TB4.truncate n p :=
  by
    intro n p
    induction n generalizing p with
    | zero => rfl
    | succ n ih =>
      cases p <;> simp [PLDeep.TB4.truncate, ih]

end Extra_TB4
