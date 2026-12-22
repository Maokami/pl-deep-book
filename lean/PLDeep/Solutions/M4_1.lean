import PLDeep.M4_1

namespace PLDeep.Solutions.M4_1

open PLDeep.M4_1

theorem sameBranches (t e : Expr) : Contextual (.ite t e e) e := by
  apply contextual_iff.mpr
  change (if eval t then eval e else eval e) = eval e
  cases eval t <;> rfl

theorem contextual_trans (h₁ : Contextual e f) (h₂ : Contextual f g) :
    Contextual e g :=
  fun c => (h₁ c).trans (h₂ c)

end PLDeep.Solutions.M4_1
