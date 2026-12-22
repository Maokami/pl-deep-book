import PLDeep.TB5

namespace Extra_TB5

theorem exercise6 :
  ∀ (ρ : PLDeep.TB3.Env) (s : PLDeep.TB3.Stack), PLDeep.TB5.run ρ [.push 4, .push 9, .sub] s = some (0 :: s) :=
  by
    intro ρ s
    rfl

theorem exercise7 :
  ∀ (e : PLDeep.TB3.Expr) (c d : List PLDeep.TB3.Instr) (ρ : PLDeep.TB3.Env), PLDeep.TB5.validate e c = true → PLDeep.TB5.validate e d = true → PLDeep.TB5.run ρ c [] = PLDeep.TB5.run ρ d [] :=
  by
    intro e c d ρ hc hd
    exact (PLDeep.TB5.checked hc ρ).trans (PLDeep.TB5.checked hd ρ).symm

theorem exercise8 :
  ∀ (ρ : PLDeep.TB3.Env) (c d : List PLDeep.TB3.Instr) (s : List PLDeep.TB3.Expr), PLDeep.TB5.symbolic c s = PLDeep.TB5.symbolic d s → PLDeep.TB5.run ρ c (List.map (PLDeep.TB3.eval ρ) s) = PLDeep.TB5.run ρ d (List.map (PLDeep.TB3.eval ρ) s) :=
  by
    intro ρ c d s h
    calc
      PLDeep.TB5.run ρ c (List.map (PLDeep.TB3.eval ρ) s) = (PLDeep.TB5.symbolic c s).map (List.map (PLDeep.TB3.eval ρ)) := PLDeep.TB5.symbolicSound ρ c s
      _ = (PLDeep.TB5.symbolic d s).map (List.map (PLDeep.TB3.eval ρ)) := by rw [h]
      _ = PLDeep.TB5.run ρ d (List.map (PLDeep.TB3.eval ρ) s) := (PLDeep.TB5.symbolicSound ρ d s).symm

end Extra_TB5
