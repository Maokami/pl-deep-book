import PLDeep.M4_2

namespace PLDeep.Solutions.M4_2

open PLDeep.M4_2

def useId : Term := .app (.lam (.app (.var 0) .unit)) (.lam (.var 0))

theorem useIdTyped : HasType [] useId .unit := by
  apply HasType.app (A := .arr .unit .unit)
  · exact .lam (.app (.var rfl) .unit)
  · exact .lam (.var rfl)

theorem useIdTerminates : Eval [] useId .unit :=
  closedUnit useIdTyped

theorem useIdFuel : evalFuel 3 [] useId = some .unit := rfl

end PLDeep.Solutions.M4_2
