import PLDeep.M2_1

namespace PLDeep.Solutions.M2_1
open PLDeep.M2_1

theorem innerBinderShadows :
    encode [] (.lam "x" (.lam "x" (.var "x"))) =
      .lam (.lam (.bound 0)) := rfl

theorem freeNameSurvives :
    (encode [] (.lam "x" (.app (.var "x") (.var "y")))).freeVars = ["y"] := rfl

theorem sameFreeNamesCanHideCapture :
    encode [] (.lam "x" (.lam "z" (.var "x"))) ≠
      encode [] (.lam "z" (.lam "z" (.var "z"))) := by decide

end PLDeep.Solutions.M2_1
