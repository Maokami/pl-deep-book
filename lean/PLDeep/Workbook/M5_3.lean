import PLDeep.M5_3

namespace Extra_M5_3

theorem exercise6 :
  PLDeep.M5_3.universeType 1 ≠ PLDeep.M5_3.universeType 0 :=
  PLDeep.M5_3.universe_not_its_own_type 1

theorem exercise7 :
  ∀ (i j k : Nat), i ≤ k → j ≤ k → PLDeep.M5_3.productLevel i j ≤ k :=
  by
    intro i j k hi hj
    change max i j ≤ k
    exact Nat.max_le.mpr ⟨hi, hj⟩

theorem exercise8 :
  ∀ (t : PLDeep.M5_3.Tree Nat), PLDeep.M5_3.Tree.fold (fun _ : Nat => 0) Nat.add t = 0 :=
  by
    intro t
    induction t with
    | leaf a => rfl
    | node l r ihl ihr =>
        change PLDeep.M5_3.Tree.fold (fun _ : Nat => 0) Nat.add l + PLDeep.M5_3.Tree.fold (fun _ : Nat => 0) Nat.add r = 0
        rw [ihl, ihr]

end Extra_M5_3
