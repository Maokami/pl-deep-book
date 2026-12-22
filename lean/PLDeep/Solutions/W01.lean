import PLDeep.W01

namespace PLDeep.Solutions.W01

open PLDeep.W01

theorem not_symmetric_le : ¬ (∀ {a b : Nat}, a ≤ b → b ≤ a) := by
  intro symm
  have bad := symm (show 0 ≤ 1 by decide)
  omega

theorem onKernelClass (f : α → β) (related : kernel f a b) :
    Subset (kernel f a) (kernel f b) := by
  intro x h
  exact (sameClass (kernel_equivalence f) related _).mp h

theorem noSharedParity : ¬ ∃ n, sameParity 3 n ∧ sameParity 8 n := by
  intro ⟨n, h₁, h₂⟩
  exact parityExample.2 (classOverlap (kernel_equivalence _) h₁ h₂)

theorem increment_image :
    Image (fun n : Nat => n + 1) (fun n => n ≤ 2) 3 :=
  ⟨2, by decide, rfl⟩

theorem successor_composition :
    Compose (Graph (fun n : Nat => n + 1)) (Graph (fun n : Nat => n + 1)) 0 2 :=
  ⟨1, rfl, rfl⟩

end PLDeep.Solutions.W01
