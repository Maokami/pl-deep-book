import PLDeep.M3_3

namespace PLDeep.Solutions.M3_3
open PLDeep.M3_3

theorem flsTyped : HasType 0 [] fls boolTy :=
  .tyLam (.lam (by simp [α]) (.lam (by simp [α]) (.var rfl)))

theorem openUnderAll :
    (Ty.all (.arr (.var 1) (.var 0))).openWith (.var 0) =
      .all (.arr (.var 1) (.var 0)) := rfl

end PLDeep.Solutions.M3_3
