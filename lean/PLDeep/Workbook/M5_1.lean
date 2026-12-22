import PLDeep.M5_1

namespace Extra_M5_1

theorem exercise6 :
  PLDeep.M5_1.inst (.sigma (.var 1) (.var 1)) (.var 2) = .sigma (.var 0) (.var 3) :=
  rfl

theorem exercise7 :
  ∀ (e arg : PLDeep.M5_1.Expr), PLDeep.M5_1.inst (PLDeep.M5_1.weaken e) arg = e → PLDeep.M5_1.inst (PLDeep.M5_1.weaken (.refl e)) arg = .refl e :=
  by
    intro e arg h
    exact congrArg PLDeep.M5_1.Expr.refl h

theorem exercise8 :
  ∀ (a b : PLDeep.M5_1.Expr), PLDeep.M5_1.lookup [a, b] 2 = none :=
  fun _ _ => rfl

end Extra_M5_1
