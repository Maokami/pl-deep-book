import PLDeep.TB5

namespace PLDeep.Solutions.TB5

open PLDeep.TB3 PLDeep.TB5

theorem foldedRun (ρ : Env) : run ρ [.push 5] [] = some [5] :=
  checked acceptsFolded ρ

end PLDeep.Solutions.TB5
