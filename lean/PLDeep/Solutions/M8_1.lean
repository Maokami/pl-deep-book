import PLDeep.M8_1

namespace PLDeep.Solutions.M8_1

open PLDeep.M8_1

theorem reversePair :
    check (.pair (.use 2) (.use 1)) [(1, .token), (2, .token)] =
      some (.tensor .token .token) := rfl

end PLDeep.Solutions.M8_1
