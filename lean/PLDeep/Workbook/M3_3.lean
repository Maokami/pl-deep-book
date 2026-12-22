import PLDeep.M3_3

namespace Extra_M3_3

theorem exercise6 :
  PLDeep.M3_3.HasType 0 [] (.tyApp PLDeep.M3_3.two PLDeep.M3_3.boolTy) (.arr (.arr PLDeep.M3_3.boolTy PLDeep.M3_3.boolTy) (.arr PLDeep.M3_3.boolTy PLDeep.M3_3.boolTy)) :=
  PLDeep.M3_3.HasType.tyApp PLDeep.M3_3.twoTyped PLDeep.M3_3.boolTyScoped

theorem exercise7 :
  PLDeep.M3_3.HasType 1 [PLDeep.M3_3.Ty.var 0] (.tyLam (.var 0)) (.all (.var 1)) :=
  PLDeep.M3_3.HasType.tyLam (PLDeep.M3_3.HasType.var rfl)

theorem exercise8 :
  PLDeep.M3_3.Ty.openWith (.all (.arr (.var 0) (.arr (.var 1) (.var 2)))) (.arr (.var 0) (.var 0)) = PLDeep.M3_3.Ty.all (.arr (.var 0) (.arr (.arr (.var 1) (.var 1)) (.var 1))) :=
  rfl

end Extra_M3_3
