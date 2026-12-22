import PLDeep.TB6

namespace Extra_TB6

theorem exercise6 :
  ∀ (ρ : PLDeep.TB3.Env) (x : Nat) (k : List PLDeep.TB3.Instr) (s : PLDeep.TB3.Stack), PLDeep.TB5.run ρ (PLDeep.TB3.Instr.sub :: k) (x :: 0 :: s) = PLDeep.TB5.run ρ k (0 :: s) :=
  by
    intro ρ x k s
    simp only [PLDeep.TB5.run, Nat.zero_sub]

theorem exercise7 :
  ∀ (ρ : PLDeep.TB3.Env) (l r : PLDeep.TB3.Expr) (k : List PLDeep.TB3.Instr) (s : PLDeep.TB3.Stack), PLDeep.TB5.run ρ (PLDeep.TB3.compile l ++ (PLDeep.TB3.compile r ++ k)) s = PLDeep.TB5.run ρ k (PLDeep.TB3.eval ρ r :: PLDeep.TB3.eval ρ l :: s) :=
  by
    intro ρ l r k s
    exact (PLDeep.TB6.compileSuffix ρ l (PLDeep.TB3.compile r ++ k) s).trans
        (PLDeep.TB6.compileSuffix ρ r k (PLDeep.TB3.eval ρ l :: s))

theorem exercise8 :
  ∀ (ρ : PLDeep.TB3.Env) (a : List PLDeep.TB3.Instr × PLDeep.TB3.Stack) (t u : PLDeep.TB3.Stack), PLDeep.TB3.Star (PLDeep.TB3.Target ρ) a ([], t) → PLDeep.TB3.Star (PLDeep.TB3.Target ρ) a ([], u) → t = u :=
  by
    intro ρ a t u ht hu
    have et : PLDeep.TB5.run ρ a.1 a.2 = Option.some t :=
        PLDeep.TB6.targetRunPath ht
    have eu : PLDeep.TB5.run ρ a.1 a.2 = Option.some u :=
        PLDeep.TB6.targetRunPath hu
    exact Option.some.inj (et.symm.trans eu)

end Extra_TB6
