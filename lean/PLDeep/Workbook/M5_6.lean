import PLDeep.M5_6

namespace Extra_M5_6

theorem exercise6 :
  PLDeep.M5_6.inferClosed 20 (.refl (.univ 2)) = .ok (.id (.univ 3) (.univ 2) (.univ 2)) :=
  rfl

theorem exercise7 :
  PLDeep.M5_6.inferClosed 30 (.snd (.refl (.univ 0))) = .error (.expectedSigma (.id (.univ 1) (.univ 0) (.univ 0))) :=
  rfl

theorem exercise8 :
  PLDeep.M5_6.inferClosed 30 (.ann (.univ 0) (.refl (.univ 0))) = .error (.expectedUniverse (.id (.univ 1) (.univ 0) (.univ 0))) :=
  rfl

end Extra_M5_6
