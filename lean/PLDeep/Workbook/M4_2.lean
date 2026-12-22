import PLDeep.M4_2

namespace Extra_M4_2

theorem exercise6 :
  ∀ (A B : PLDeep.M4_2.Ty) (v : PLDeep.M4_2.Value), PLDeep.M4_2.Good PLDeep.M4_2.Ty.unit v → ¬ PLDeep.M4_2.Good (PLDeep.M4_2.Ty.arr A B) v :=
  by
    intro A B v hu hf
    change v = PLDeep.M4_2.Value.unit at hu
    subst v
    exact hf

theorem exercise7 :
  ∀ (v : PLDeep.M4_2.Value) (ρ : PLDeep.M4_2.Env), PLDeep.M4_2.Eval (PLDeep.M4_2.Value.clos (PLDeep.M4_2.Term.var 1) [v] :: ρ) (PLDeep.M4_2.Term.app (PLDeep.M4_2.Term.var 0) PLDeep.M4_2.Term.unit) v :=
  by
    intro v ρ
    exact PLDeep.M4_2.Eval.app (PLDeep.M4_2.Eval.var rfl) PLDeep.M4_2.Eval.unit (PLDeep.M4_2.Eval.var rfl)

theorem exercise8 :
  ∀ (A B : PLDeep.M4_2.Ty) (v : PLDeep.M4_2.Value), PLDeep.M4_2.Good B v → PLDeep.M4_2.Good (PLDeep.M4_2.Ty.arr A B) (PLDeep.M4_2.Value.clos (PLDeep.M4_2.Term.var 1) [v]) :=
  by
    intro A B v hv
    exact fun w hw => ⟨v, PLDeep.M4_2.Eval.var rfl, hv⟩

end Extra_M4_2
