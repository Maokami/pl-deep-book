import PLDeep.M4_2

/-! # 추상 기계와 프로그램 변환 -/
namespace PLDeep.M4_5

open PLDeep.M4_2

inductive Kont where
  | done
  | arg (term : Term) (env : Env) (rest : Kont)
  | call (body : Term) (env : Env) (rest : Kont)

inductive State where
  | eval (term : Term) (env : Env) (kont : Kont)
  | ret (value : Value) (kont : Kont)

inductive Step : State → State → Prop where
  | unit : Step (.eval .unit ρ k) (.ret .unit k)
  | var : ρ[i]? = some v → Step (.eval (.var i) ρ k) (.ret v k)
  | lam : Step (.eval (.lam b) ρ k) (.ret (.clos b ρ) k)
  | app : Step (.eval (.app f a) ρ k) (.eval f ρ (.arg a ρ k))
  | arg : Step (.ret (.clos b saved) (.arg a ρ k)) (.eval a ρ (.call b saved k))
  | call : Step (.ret w (.call b saved k)) (.eval b (w :: saved) k)

theorem Step.deterministic (h₁ : Step s t₁) (h₂ : Step s t₂) : t₁ = t₂ := by
  cases h₁ <;> cases h₂ <;> simp_all

inductive Run : State → State → Prop where
  | refl : Run s s
  | step : Step s t → Run t u → Run s u

theorem Run.trans (h : Run s t) (h' : Run t u) : Run s u := by
  induction h with
  | refl => exact h'
  | step hs _ ih => exact .step hs (ih h')

theorem eval_to_run (he : Eval ρ e v) (k : Kont) :
    Run (.eval e ρ k) (.ret v k) := by
  induction he generalizing k with
  | unit => exact .step .unit .refl
  | var h => exact .step (.var h) .refl
  | lam => exact .step .lam .refl
  | app hf ha hb ihf iha ihb =>
    exact .step .app ((ihf _).trans (.step .arg ((iha _).trans (.step .call (ihb _)))))

/-- Run a continuation conceptually, using the big-step evaluator for suspended terms. -/
inductive Finish : Kont → Value → Value → Prop where
  | done : Finish .done v v
  | arg : Eval ρ a w → Eval (w :: saved) b r → Finish k r v →
      Finish (.arg a ρ k) (.clos b saved) v
  | call : Eval (w :: saved) b r → Finish k r v →
      Finish (.call b saved k) w v

def Answers (s : State) (v : Value) : Prop :=
  match s with
  | .eval e ρ k => ∃ w, Eval ρ e w ∧ Finish k w v
  | .ret w k => Finish k w v

theorem step_back (hs : Step s t) (h : Answers t v) : Answers s v := by
  cases hs with
  | unit => exact ⟨_, .unit, h⟩
  | var hw => exact ⟨_, .var hw, h⟩
  | lam => exact ⟨_, .lam, h⟩
  | app =>
    obtain ⟨w, ef, hk⟩ := h
    cases hk with
    | arg ea eb rest => exact ⟨_, .app ef ea eb, rest⟩
  | arg =>
    obtain ⟨w, ea, hk⟩ := h
    cases hk with
    | call eb rest => exact .arg ea eb rest
  | call =>
    obtain ⟨r, eb, hk⟩ := h
    exact .call eb hk

theorem run_back (hr : Run s t) (h : Answers t v) : Answers s v := by
  induction hr with
  | refl => exact h
  | step hs _ ih => exact step_back hs (ih h)

theorem machine_iff_eval :
    Run (.eval e ρ .done) (.ret v .done) ↔ Eval ρ e v := by
  constructor
  · intro hr
    obtain ⟨w, he, hk⟩ := run_back hr (show Answers (.ret v .done) v from .done)
    cases hk
    exact he
  · intro he
    exact eval_to_run he .done

theorem identity_run :
    Run (.eval (.app (.lam (.var 0)) .unit) [] .done) (.ret .unit .done) := by
  exact .step .app (.step .lam (.step .arg (.step .unit (.step .call
    (.step (.var rfl) .refl)))))

end PLDeep.M4_5
