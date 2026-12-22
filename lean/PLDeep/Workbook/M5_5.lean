import PLDeep.M5_5

namespace Extra_M5_5

theorem exercise6 :
  PLDeep.M5_5.normalize 10 0 (.ann (.univ 1) (.var 7)) = .ok (.univ 1) :=
  rfl

theorem exercise7 :
  PLDeep.M5_5.normalize 20 1 (.app (.snd (.var 0)) (.fst (.pair (.univ 2) (.univ 3)))) = .ok (.app (.snd (.var 0)) (.univ 2)) :=
  rfl

theorem exercise8 :
  PLDeep.M5_5.quote 8 1 (.lam (.var 1) []) = .error (.unboundIndex 1) :=
  rfl

end Extra_M5_5
