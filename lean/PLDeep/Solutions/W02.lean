import PLDeep.W02

namespace PLDeep.Solutions.W02

open PLDeep.W02

theorem triangular_mono_step (n : Nat) : triangular n ≤ triangular (n + 1) := by
  change triangular n ≤ triangular n + (n + 1)
  omega

theorem leaves_positive (t : Tree) : 0 < leaves t := by
  rw [leaves_eq_forks_add_one]
  omega

theorem collect_empty (t : Tree) : (collect t []).length = leaves t := by
  simpa using collect_length t []

theorem singleEdge (edge : step a b) : Path step a b :=
  .cons edge .refl

theorem halveDepth_eight : halveDepth 8 = 3 := by
  rw [halveDepth, ite_eq_right (by decide)]
  change 1 + halveDepth 4 = 3
  rw [halveDepth, ite_eq_right (by decide)]
  change 1 + (1 + halveDepth 2) = 3
  rw [halveDepth, ite_eq_right (by decide)]
  change 1 + (1 + (1 + halveDepth 1)) = 3
  rw [halveDepth, ite_eq_left (by decide)]

end PLDeep.Solutions.W02
