import PLDeep.M4_3

namespace PLDeep.Solutions.M4_3

open PLDeep.M4_3

theorem listRel_length (h : ListRel R as bs) : as.length = bs.length := by
  induction h with
  | nil => rfl
  | cons _ _ ih => exact congrArg Nat.succ ih

theorem map_duplicates {A B : Type u} (f : A → B) (xs : List A) :
    (xs.flatMap fun x => [x, x]).map f = (xs.map f).flatMap (fun x => [x, x]) :=
  map_commutes _ duplicate_param f xs

end PLDeep.Solutions.M4_3
