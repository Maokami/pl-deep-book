import PLDeep.M4_5

namespace ScopeLab
open PLDeep.M4_2 PLDeep.M4_5

-- 호출 위치의 환경은 [x, f]이다. f의 본문은 λy. x의 몸체이다.
def invoke : Term := .app (.var 1) (.var 0)
def caller (old now : Value) : Env := [now, .clos (.var 1) [old]]

-- 인수는 호출 환경에서 구하고 본문은 저장한 환경을 확장해 실행한다.
theorem lexical (old now : Value) :
    Eval (caller old now) invoke old := by
  apply Eval.app (b := .var 1) (saved := [old]) (w := now)
  · exact .var rfl
  · exact .var rfl
  · exact .var rfl

theorem machine (old now : Value) :
    Run (.eval invoke (caller old now) .done) (.ret old .done) :=
  machine_iff_eval.mpr (lexical old now)

-- 마지막 본문 실행에서 환경을 잘못 선택하면 무슨 값이 나오는가?
theorem staleChoice (old now : Value) :
    Eval (now :: caller old now) (.var 1) now := .var rfl

-- 호출자 x에 항등 함수를 주고 캡처한 x에는 유일값을 준다.
def identity : Value := .clos (.var 0) []
theorem separated :
    Eval (caller .unit identity) invoke .unit ∧
    Eval (identity :: caller .unit identity) (.var 1) identity ∧
    (Value.unit ≠ identity) := by
  refine ⟨lexical _ _, staleChoice _ _, ?_⟩
  intro h
  cases h

#print axioms lexical
#print axioms machine
#print axioms staleChoice
#print axioms separated
end ScopeLab
