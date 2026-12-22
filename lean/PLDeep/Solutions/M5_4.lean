import PLDeep.M5_4

namespace PLDeep.Solutions.M5_4

open PLDeep.M5_4

theorem add_zero_function : (fun n : Nat => 0 + n) = id :=
  funext_via_quot Nat.zero_add

theorem parity_one_three : parity (Quot.mk EvenDiff 1) = parity (Quot.mk EvenDiff 3) :=
  congrArg parity class_one_three

theorem parity_one_three_by_reduction :
    parity (Quot.mk EvenDiff 1) = parity (Quot.mk EvenDiff 3) := rfl

#print axioms parity_one_three
#print axioms parity_one_three_by_reduction

end PLDeep.Solutions.M5_4
