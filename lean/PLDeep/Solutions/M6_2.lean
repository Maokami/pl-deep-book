import PLDeep.M6_2

namespace PLDeep.Solutions.M6_2

open PLDeep.M6_2

theorem countdown : WhileEval (fun n : Nat => decide (0 < n)) (fun n => n - 1) 2 0 :=
  approxSound (n := 3) rfl

end PLDeep.Solutions.M6_2
