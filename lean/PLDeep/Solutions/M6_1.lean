import PLDeep.M6_1

namespace PLDeep.Solutions.M6_1

open PLDeep.M6_1

theorem pairEta (h : Nat → Nat × Bool) : (fun x => ((h x).1, (h x).2)) = h :=
  productEta (typeProduct Nat Bool) h

end PLDeep.Solutions.M6_1
