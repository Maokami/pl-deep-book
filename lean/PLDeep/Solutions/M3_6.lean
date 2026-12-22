import PLDeep.M3_6

namespace PLDeep.Solutions.M3_6
open PLDeep.M3_6

theorem widerDomain :
    Sub (.arr .top .base) (.arr .base .top) :=
  .arr .top .top

theorem reverseFails :
    ¬ Sub (.arr .base .top) (.arr .top .base) := by
  intro h
  cases h with
  | arr hDom _ => cases hDom

theorem duplicateApplied :
    kindOf [.star] (.app duplicate (.var 0)) = some .star := rfl

theorem duplicateNotAnArrowOperand :
    kindOf [] (.fnTy duplicate duplicate) = none := rfl

end PLDeep.Solutions.M3_6
