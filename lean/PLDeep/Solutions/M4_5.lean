import PLDeep.M4_5

namespace PLDeep.Solutions.M4_5

open PLDeep.M4_5

open PLDeep.M4_2

theorem closure_capture :
    Run (.eval (.app (.app (.lam (.lam (.var 1))) .unit) .unit) [] .done)
      (.ret .unit .done) := by
  apply machine_iff_eval.mpr
  exact .app (.app .lam .unit .lam) .unit (.var rfl)

end PLDeep.Solutions.M4_5
