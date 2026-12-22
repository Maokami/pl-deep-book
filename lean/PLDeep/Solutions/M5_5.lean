import PLDeep.M5_5

namespace PLDeep.Solutions.M5_5

open PLDeep.M5_5

open PLDeep.M5_1

theorem under_binder :
    normalize 20 0 (.lam (.app (.lam (.var 0)) (.var 0))) = .ok (.lam (.var 0)) :=
  rfl

theorem unknown_projection :
    normalize 20 1 (.snd (.var 0)) = .ok (.snd (.var 0)) := rfl

end PLDeep.Solutions.M5_5
