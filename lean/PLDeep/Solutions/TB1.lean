import PLDeep.TB1

namespace PLDeep.Solutions.TB1

open PLDeep.TB1

theorem indexZero (l r : Delay) : Approx 0 l r := by
  intro k _ h _
  exact (Nat.not_lt_zero k h).elim

theorem delayIndexOne (l r : Delay) : Approx 1 (.tick l) (.tick r) :=
  tickBoth (indexZero l r)

end PLDeep.Solutions.TB1
