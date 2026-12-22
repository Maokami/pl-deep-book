import PLDeep.M4_4

namespace Extra_M4_4

theorem exercise6 :
  ∀ {S L : Type} (step : PLDeep.M4_4.LTS S L) (p : S), PLDeep.M4_4.Bisimilar step p p :=
  by
    intro S L step p
    refine ⟨fun x y => x = y, ?_, rfl⟩
    intro x y h
    change x = y at h
    cases h
    constructor
    · intro l z hz
      exact ⟨z, hz, rfl⟩
    · intro l z hz
      exact ⟨z, hz, rfl⟩

theorem exercise7 :
  ∀ {S L : Type} (step : PLDeep.M4_4.LTS S L) (R T : S → S → Prop) (p q : S), (∀ x y, R x y → T x y) → PLDeep.M4_4.Matches step R p q → PLDeep.M4_4.Matches step T p q :=
  by
    intro S L step R T p q hsub h
    rcases h with ⟨go, back⟩
    constructor
    · intro l x hx
      obtain ⟨y, hy, hr⟩ := go l x hx
      exact ⟨y, hy, hsub x y hr⟩
    · intro l y hy
      obtain ⟨x, hx, hr⟩ := back l y hy
      exact ⟨x, hx, hsub x y hr⟩

theorem exercise8 :
  ∀ {S L : Type} (step : PLDeep.M4_4.LTS S L) (p q : S), PLDeep.M4_4.Bisimilar step p q → PLDeep.M4_4.Bisimilar step q p :=
  by
    intro S L step p q h
    obtain ⟨R, hR, hpq⟩ := h
    refine ⟨fun x y => R y x, ?_, hpq⟩
    intro x y hyx
    obtain ⟨go, back⟩ := hR y x hyx
    constructor
    · intro l x' hx
      obtain ⟨y', hy, hr⟩ := back l x' hx
      exact ⟨y', hy, hr⟩
    · intro l y' hy
      obtain ⟨x', hx, hr⟩ := go l y' hy
      exact ⟨x', hx, hr⟩

end Extra_M4_4
