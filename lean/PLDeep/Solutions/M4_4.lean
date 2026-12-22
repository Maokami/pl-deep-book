import PLDeep.M4_4

namespace PLDeep.Solutions.M4_4

open PLDeep.M4_4

theorem approx_down (h : Approx step (n + 1) p q) : Approx step n p q := by
  induction n generalizing p q with
  | zero => trivial
  | succ n ih =>
    constructor
    · intro l p' hp
      obtain ⟨q', hq, hr⟩ := h.1 l p' hp
      exact ⟨q', hq, ih hr⟩
    · intro l q' hq
      obtain ⟨p', hp, hr⟩ := h.2 l q' hq
      exact ⟨p', hp, ih hr⟩

end PLDeep.Solutions.M4_4
