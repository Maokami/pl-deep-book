import PLDeep.M7_2

namespace PLDeep.Solutions.M7_2

open PLDeep.M7_2

theorem readAfterWrite (R : Assertion) {h : Heap} (pre : sep (points 4 10) R h) :
    write 4 13 h 4 = some 13 :=
  frameRead 4 13 R (writeFrame 4 10 13 R pre)

end PLDeep.Solutions.M7_2
