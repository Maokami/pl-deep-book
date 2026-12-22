namespace PLDeep.Sample

theorem andSwap (A B : Prop) (h : A ∧ B) : B ∧ A :=
  ⟨h.right, h.left⟩

end PLDeep.Sample
