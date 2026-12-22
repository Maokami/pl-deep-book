import PLDeep.M4_1

namespace Extra_M4_1

theorem exercise6 :
  ∀ e : PLDeep.M4_1.Expr, PLDeep.M4_1.Contextual e (PLDeep.M4_1.Expr.lit (PLDeep.M4_1.eval e)) :=
  by
    intro e
    apply PLDeep.M4_1.contextual_iff.mpr
    rfl

theorem exercise7 :
  ∀ e f : PLDeep.M4_1.Expr, PLDeep.M4_1.Contextual (PLDeep.M4_1.Expr.neg e) (PLDeep.M4_1.Expr.neg f) → PLDeep.M4_1.Contextual e f :=
  by
  intro e f h
  apply PLDeep.M4_1.contextual_iff.mpr
  have hn := PLDeep.M4_1.contextual_iff.mp h
  change Bool.not (PLDeep.M4_1.eval e) = Bool.not (PLDeep.M4_1.eval f) at hn
  simpa only [Bool.not_not] using congrArg Bool.not hn

theorem exercise8 :
  ∀ t y n : PLDeep.M4_1.Expr, PLDeep.M4_1.Contextual (PLDeep.M4_1.Expr.ite (PLDeep.M4_1.Expr.neg t) n y) (PLDeep.M4_1.Expr.ite t y n) :=
  by
    intro t y n
    apply PLDeep.M4_1.contextual_iff.mpr
    change (if Bool.not (PLDeep.M4_1.eval t) then PLDeep.M4_1.eval n else PLDeep.M4_1.eval y) = (if PLDeep.M4_1.eval t then PLDeep.M4_1.eval y else PLDeep.M4_1.eval n)
    cases PLDeep.M4_1.eval t <;> rfl

end Extra_M4_1
