import PLDeep.M2_2

namespace PLDeep.Solutions.M2_2
open PLDeep.M2_1 (Tm)
open PLDeep.M2_2

theorem protectedNearest :
    rename Nat.succ (.lam (.app (.bound 0) (.bound 1))) =
      .lam (.app (.bound 0) (.bound 2)) := rfl

theorem singleLowersOlderIndex (a : Tm) : plug (.bound 2) a = .bound 1 := rfl

end PLDeep.Solutions.M2_2
