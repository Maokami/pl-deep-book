import PLDeep.TB3

namespace Extra_TB3

theorem exercise6 :
  ∀ (ρ : PLDeep.TB3.Env) (cs : List PLDeep.TB3.Instr) (l r : Nat) (s : PLDeep.TB3.Stack), PLDeep.TB3.Star (PLDeep.TB3.Target ρ) (PLDeep.TB3.Instr.sub :: cs, r :: l :: s) (cs, (l - r) :: s) :=
  fun _ρ _cs _l _r _s => PLDeep.TB3.Star.cons PLDeep.TB3.Target.subtract PLDeep.TB3.Star.nil

theorem exercise7 :
  ∀ (ρ : PLDeep.TB3.Env) (s : PLDeep.TB3.Stack) (q : List PLDeep.TB3.Instr × PLDeep.TB3.Stack), PLDeep.TB3.Star (PLDeep.TB3.Target ρ) ([], s) q → q = ([], s) :=
  by
    intro ρ s q run
    cases run with
    | nil => rfl
    | cons h _ => cases h

theorem exercise8 :
  ∀ (a b : List PLDeep.TB3.Work), PLDeep.TB3.lower (a ++ b) = PLDeep.TB3.lower a ++ PLDeep.TB3.lower b :=
  by
    intro a b
    induction a with
    | nil => rfl
    | cons w a ih =>
      cases w with
      | eval e => simp [PLDeep.TB3.lower, ih, List.append_assoc]
      | sub => simp [PLDeep.TB3.lower, ih]

end Extra_TB3
