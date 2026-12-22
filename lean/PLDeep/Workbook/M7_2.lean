import PLDeep.M7_2

namespace Extra_M7_2

theorem exercise6 :
  ∀ (a b v w : Nat), a ≠ b → PLDeep.M7_2.Disjoint (PLDeep.M7_2.cell a v) (PLDeep.M7_2.cell b w) :=
  by
    intro a b v w hab x
    by_cases hx : x = a
    · subst x
      exact Or.inr (by simp [PLDeep.M7_2.cell, hab])
    · exact Or.inl (by simp [PLDeep.M7_2.cell, hx])

theorem exercise7 :
  ∀ (P P' R : PLDeep.M7_2.Assertion) (h : PLDeep.M7_2.Heap), (∀ k, P k → P' k) → PLDeep.M7_2.sep P R h → PLDeep.M7_2.sep P' R h :=
  by
    intro P P' R h weaken pre
    rcases pre with ⟨l, r, hd, hm, hl, hr⟩
    exact ⟨l, r, hd, hm, weaken l hl, hr⟩

theorem exercise8 :
  ∀ (a b v : Nat) (R : PLDeep.M7_2.Assertion) (h : PLDeep.M7_2.Heap), b ≠ a → PLDeep.M7_2.sep (PLDeep.M7_2.points a v) R h → ∃ r : PLDeep.M7_2.Heap, R r ∧ h b = r b :=
  by
    intro a b v R h hba pre
    rcases pre with ⟨l, r, hd, hm, hl, hr⟩
    change l = PLDeep.M7_2.cell a v at hl
    subst l
    subst h
    exact ⟨r, hr, by simp [PLDeep.M7_2.merge, PLDeep.M7_2.cell, hba]⟩

end Extra_M7_2
