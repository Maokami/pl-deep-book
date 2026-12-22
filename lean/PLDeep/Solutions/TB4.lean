import PLDeep.TB4

namespace PLDeep.Solutions.TB4

open PLDeep.TB4

theorem trimEcho :
    truncate 2 (observe echo 3 0) = .read (.write 0 .cut) (.write 1 .cut) :=
  (prefixCoherent echo 2 3 (by decide) 0).trans echoPrefix

end PLDeep.Solutions.TB4
