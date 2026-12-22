import PLDeep.TB5

/-! # 연구 프로젝트: 작은 검증 컴파일러 -/

namespace PLDeep.TB6

open PLDeep.TB3 PLDeep.TB5

theorem compileSuffix (ρ : Env) (e : Expr) (tail : List Instr) (s : Stack) :
    run ρ (compile e ++ tail) s = run ρ tail (eval ρ e :: s) := by
  induction e generalizing tail s with
  | lit _ | var _ => rfl
  | sub l r ihL ihR =>
    simp only [compile, List.append_assoc, List.singleton_append]
    rw [ihL, ihR]
    rfl

theorem compilerCorrect (ρ : Env) (e : Expr) (s : Stack) :
    run ρ (compile e) s = some (eval ρ e :: s) := by
  simpa [run] using compileSuffix ρ e [] s

theorem symbolicSuffix (e : Expr) (tail : List Instr) (s : List Expr) :
    symbolic (compile e ++ tail) s = symbolic tail (normalize e :: s) := by
  induction e generalizing tail s with
  | lit _ | var _ => rfl
  | sub l r ihL ihR =>
    simp only [compile, List.append_assoc, List.singleton_append]
    rw [ihL, ihR]
    rfl

theorem validatesCompiler (e : Expr) : validate e (compile e) = true := by
  have h := symbolicSuffix e [] []
  simp [validate, show symbolic (compile e) [] = some [normalize e] by
    simpa [symbolic] using h]

def compileFolded : Expr → List Instr := fun e => compile (normalize e)

theorem optimizedCorrect (ρ : Env) (e : Expr) (s : Stack) :
    run ρ (compileFolded e) s = some (eval ρ e :: s) := by
  rw [compileFolded, compilerCorrect, normalizeSound]

theorem targetDeterministic {ρ : Env} {a b c}
    (h₁ : Target ρ a b) (h₂ : Target ρ a c) : b = c := by
  cases h₁ <;> cases h₂ <;> rfl

theorem targetRunStep {ρ : Env} {a b} (h : Target ρ a b) :
    run ρ a.1 a.2 = run ρ b.1 b.2 := by
  cases h <;> rfl

theorem targetRunPath {ρ : Env} {a b} (h : Star (Target ρ) a b) :
    run ρ a.1 a.2 = run ρ b.1 b.2 := by
  induction h with
  | nil => rfl
  | cons first _ ih => exact (targetRunStep first).trans ih

end PLDeep.TB6
