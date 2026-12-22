import PLDeep.TB6
open PLDeep.TB3 PLDeep.TB5 PLDeep.TB6

namespace FinalLab

-- 첫 실험. 스택 맨 위가 목록의 왼쪽이다.
def src : Expr := .sub (.lit 7) (.sub (.lit 2) (.lit 1))
def flipped : List Instr := [.push 2, .push 1, .sub, .push 7, .sub]

#eval eval (fun _ => 0) src
#eval run (fun _ => 0) (compile src) [42]
#eval run (fun _ => 0) flipped [42]
#eval validate src flipped

theorem keepsTail (ρ : Env) (s : Stack) :
    run ρ (compile src) s = some (6 :: s) := by
  exact compilerCorrect ρ src s

theorem wrongOrder (ρ : Env) (s : Stack) :
    run ρ flipped s = some (0 :: s) := rfl

-- 두 번째 실험. 같은 동작이어도 검사기가 거절할 수 있다.
def old : Expr := .sub (.var 0) (.lit 0)
def shortCode : List Instr := [.load 0]

theorem optimizeZero (ρ : Env) (s : Stack) :
    run ρ shortCode s = some (eval ρ old :: s) := by
  simp [run, shortCode, old, eval]

theorem rejected : validate old shortCode = false := by decide

theorem incomplete :
    ¬ (∀ (e : Expr) (cs : List Instr),
        (∀ ρ : Env, run ρ cs [] = some [eval ρ e]) → validate e cs = true) := by
  intro complete
  have ok := complete old shortCode (fun ρ => optimizeZero ρ [])
  rw [rejected] at ok
  contradiction

#print axioms keepsTail
#print axioms wrongOrder
#print axioms optimizeZero
#print axioms rejected
#print axioms incomplete
end FinalLab
