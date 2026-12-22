import PLDeep.M7_3

namespace PLDeep.Solutions.M7_3

open PLDeep.M7_3

theorem positiveSum {x y : Int} (hx : sign x = .pos) (hy : sign y = .pos) :
    sign (x + y) = .pos := by
  simpa [hx, hy, addTable] using addTableSound x y

end PLDeep.Solutions.M7_3
