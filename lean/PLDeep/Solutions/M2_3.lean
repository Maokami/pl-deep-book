import PLDeep.M2_3

namespace PLDeep.Solutions.M2_3
open PLDeep.M2_1 (Tm)
open PLDeep.M2_3

def identity : Tm := .lam (.bound 0)

theorem identityStep : Step (.app identity identity) identity :=
  .beta .lam

theorem identityEval : Eval (.app identity identity) identity :=
  .app .lam .lam .lam

theorem freeStuck (x : String) :
    ¬ Value (.free x) ∧ ¬ (∃ u, Step (.free x) u) := by
  constructor
  · intro h
    cases h
  · intro ⟨_, h⟩
    cases h

end PLDeep.Solutions.M2_3
