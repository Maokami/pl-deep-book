import PLDeep.M2_4

namespace PLDeep.Solutions.M2_4
open PLDeep.M2_4

theorem alternatingTrace : Trace Tick false [true, false, true] :=
  .next (.flip false) (.next (.flip true) (.next (.flip false) .stop))

theorem deadEndCannotRun (dead : ∀ t, ¬ R s t) : ¬ MayRun R s := by
  intro run
  obtain ⟨t, h, _⟩ := unfoldRun run
  exact dead t h

end PLDeep.Solutions.M2_4
