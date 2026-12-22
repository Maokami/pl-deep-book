import PLDeep.W05

namespace PLDeep.Solutions.W05

open PLDeep.W05

theorem bool_double_application :
    Models boolModel (.eq (.app (.app .constant)) .constant) :=
  rfl

theorem nat_pointwise : Models natModel pointwise := by
  change ∀ x : Nat, ∃ y : Nat, x ≤ y
  exact fun x => ⟨x, Nat.le_refl x⟩

theorem nat_not_uniform : ¬ Models natModel uniform := by
  change ¬ (∃ y : Nat, ∀ x : Nat, x ≤ y)
  intro ⟨y, all⟩
  have bad := all (y + 1)
  omega

def singleton : Model where
  Domain := Unit
  c := ()
  f := id
  r := Eq

theorem singleton_uniform : Models singleton uniform := by
  change ∃ y : Unit, ∀ x : Unit, x = y
  exact ⟨(), fun x => by cases x; rfl⟩

theorem bool_no_fixed_point : ¬ Models boolModel hasFixedPoint := by
  change ¬ (∃ x : Bool, Bool.not x = x)
  intro ⟨x, fixed⟩
  cases x <;> cases fixed

end PLDeep.Solutions.W05
