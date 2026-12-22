import PLDeep.M8_2

namespace PLDeep.Solutions.M8_2

open PLDeep.M8_2

theorem trueWeight : weight (restrict id coin) = 1 := by
  rw [coinConditioned.1]
  rfl

end PLDeep.Solutions.M8_2
