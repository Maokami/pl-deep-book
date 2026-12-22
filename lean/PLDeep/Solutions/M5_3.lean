import PLDeep.M5_3

namespace PLDeep.Solutions.M5_3

open PLDeep.M5_3

theorem mirror_twice (t : Tree A) : t.mirror.mirror = t := by
  induction t with
  | leaf a => rfl
  | node l r ihl ihr =>
    change Tree.node l.mirror.mirror r.mirror.mirror = Tree.node l r
    rw [ihl, ihr]

end PLDeep.Solutions.M5_3
