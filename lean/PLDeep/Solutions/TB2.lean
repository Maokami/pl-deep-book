import PLDeep.TB2

namespace PLDeep.Solutions.TB2

open PLDeep.TB2

theorem loggedFailure :
    Eval (Seq (.emit 4 (.ret 7)) (fun n => .emit n .fail)) ([4, 7], none) :=
  (adequate _ _).mpr rfl

end PLDeep.Solutions.TB2
