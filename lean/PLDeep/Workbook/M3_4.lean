import PLDeep.M3_4

namespace Extra_M3_4

theorem exercise6 :
  PLDeep.M3_4.applySubst (PLDeep.M3_4.compose [(0, .bool), (1, .nat)] [(0, .var 1)]) (.prod (.var 0) (.var 1)) = PLDeep.M3_4.Ty.prod .nat .nat :=
  rfl

theorem exercise7 :
  PLDeep.M3_4.principalCandidate 0 (.letIn "x" (.nat 5) (.letIn "x" (.pair (.var "x") (.bool true)) (.var "x"))) = .ok ⟨[], .prod .nat .bool⟩ :=
  rfl

theorem exercise8 :
  PLDeep.M3_4.unify 2 [(.var 0, .var 1), (.var 1, .prod .nat (.var 0))] = .error (.occurs 1 (.prod .nat (.var 1))) :=
  rfl

end Extra_M3_4
