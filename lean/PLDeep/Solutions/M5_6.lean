import PLDeep.M5_6

namespace PLDeep.Solutions.M5_6

open PLDeep.M5_6

open PLDeep.M5_1

theorem rejects_bare_lambda :
    inferClosed 100 (.lam (.var 0)) = .error (.cannotInfer (.lam (.var 0))) := rfl

theorem rejects_bad_path :
    checkClosed 100 (.refl (.univ 1)) (.id (.univ 3) (.univ 2) (.univ 2)) =
      .error (.mismatch (.univ 2) (.univ 3)) := rfl

end PLDeep.Solutions.M5_6
