import PLDeep.M2_3

namespace Extra_M2_3

theorem exercise6 :
  ∀ {t u : PLDeep.M2_1.Tm}, PLDeep.M2_3.Value t → PLDeep.M2_3.Steps t u → t = u :=
  by
    intro t u hv hs
    cases hs with
    | refl => rfl
    | next h _ => exact (PLDeep.M2_3.valueNoStep hv h).elim

theorem exercise7 :
  ∀ {t u w v : PLDeep.M2_1.Tm}, PLDeep.M2_3.Step t u → PLDeep.M2_3.Step t w → PLDeep.M2_3.Eval u v → PLDeep.M2_3.Eval w v :=
  by
    intro t u w v hu hw he
    have e : u = w := PLDeep.M2_3.deterministic hu hw
    cases e
    exact he

theorem exercise8 :
  ∀ {f g a b : PLDeep.M2_1.Tm}, PLDeep.M2_3.Eval f g → PLDeep.M2_3.Eval a b → PLDeep.M2_3.Steps (PLDeep.M2_1.Tm.app f a) (PLDeep.M2_1.Tm.app g b) :=
  by
    intro f g a b hf ha
    exact PLDeep.M2_3.stepsTrans
        (PLDeep.M2_3.stepsLeft (PLDeep.M2_3.evalToSteps hf) a)
        (PLDeep.M2_3.stepsRight (PLDeep.M2_3.evalValue hf) (PLDeep.M2_3.evalToSteps ha))

end Extra_M2_3
