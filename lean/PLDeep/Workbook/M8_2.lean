import PLDeep.M8_2

namespace Extra_M8_2

theorem exercise6 :
  ∀ {α : Type} {R T : α → α → Prop} {i s : α}, (∀ a b, R a b → T a b) → PLDeep.M8_2.Reach R i s → PLDeep.M8_2.Reach T i s :=
  by
    intro α R T i s incl run
    induction run with
    | start => exact PLDeep.M8_2.Reach.start
    | next _ h ih => exact PLDeep.M8_2.Reach.next ih (incl _ _ h)

theorem exercise7 :
  ∀ {s : PLDeep.M8_2.State}, PLDeep.M8_2.Reach PLDeep.M8_2.Step PLDeep.M8_2.initial s → s.leftIn = false → s.rightIn = false → s.owner = PLDeep.M8_2.Owner.free :=
  by
    intro s run hl hr
    have hc := PLDeep.M8_2.lockInvariant run
    cases ho : s.owner with
    | free => rfl
    | left =>
        have bad : false = true := hl.symm.trans (hc.1.mpr ho)
        cases bad
    | right =>
        have bad : false = true := hr.symm.trans (hc.2.mpr ho)
        cases bad

theorem exercise8 :
  ∀ {α : Type} (event : α → Bool) (p : PLDeep.M8_2.WeightedList α), PLDeep.M8_2.restrict event (PLDeep.M8_2.restrict event p) = PLDeep.M8_2.restrict event p :=
  by
    intro α event p
    induction p with
    | nil => rfl
    | cons x xs ih =>
        cases x with
        | mk a w =>
            cases h : event a <;>
              simp [PLDeep.M8_2.restrict, h, PLDeep.M8_2.restrict] at ih ⊢ <;>
              simp [ih]

end Extra_M8_2
