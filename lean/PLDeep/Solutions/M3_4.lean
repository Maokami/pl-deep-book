import PLDeep.M3_4

namespace PLDeep.Solutions.M3_4
open PLDeep.M3_4

theorem solvesChain :
    unify 8 [(.var 0, .var 1), (.var 1, .nat)] =
      .ok [(0, .nat), (1, .nat)] := rfl

theorem capturedParameterStaysMonomorphic :
    principalCandidate 32 (.lam "x" (.letIn "y" (.var "x") (.var "y"))) =
      .ok ⟨[0], .arr (.var 0) (.var 0)⟩ := rfl

theorem zeroBudgetIsSeparate :
    unify 0 [(.nat, .nat)] = .error .budget := rfl

end PLDeep.Solutions.M3_4
