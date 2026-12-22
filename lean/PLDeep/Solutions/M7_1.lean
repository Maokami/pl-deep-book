import PLDeep.M7_1

namespace PLDeep.Solutions.M7_1

open PLDeep.M7_1

theorem setSeven :
    Valid (fun _ => True) (.assign 0 (fun _ => 7)) (fun s => s 0 = 7) := by
  have derivation : Derives (fun _ => True) (.assign 0 (fun _ => 7)) (fun s => s 0 = 7) :=
    .consequence
      (fun _ _ => by simp [update])
      (.assign (fun s => s 0 = 7))
      (fun _ h => h)
  exact sound derivation

end PLDeep.Solutions.M7_1
