import PLDeep.M5_1

namespace PLDeep.Solutions.M5_1

open PLDeep.M5_1

theorem weaken_keeps_lambda_bound :
    weaken (.lam (.app (.var 0) (.var 1))) = .lam (.app (.var 0) (.var 2)) := rfl

theorem older_universe : lookup [.var 0, .univ 0] 1 = some (.univ 0) := rfl

end PLDeep.Solutions.M5_1
