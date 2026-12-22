import PLDeep.M3_1

namespace PLDeep.Solutions.M3_1
open PLDeep.M2_1 (Tm)
open PLDeep.M2_3 (Step Steps Value)
open PLDeep.M3_1

theorem openVarTyped : HasType [.base] (.bound 0) .base :=
  .var rfl

theorem openVarStuck : ¬ Value (.bound 0) ∧ ¬ (∃ u, Step (.bound 0) u) := by
  constructor
  · intro h
    cases h
  · intro ⟨_, h⟩
    cases h

theorem reachableNormalIsValue (ht : HasType [] t a) (hs : Steps t u)
    (normal : ∀ v, ¬ Step u v) : Value u := by
  rcases progress (preservationMany hs ht) with value | ⟨v, step⟩
  · exact value
  · exact (normal v step).elim

end PLDeep.Solutions.M3_1
