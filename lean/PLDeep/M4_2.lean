/-! # 논리적 관계와 정규화 -/
namespace PLDeep.M4_2

inductive Ty where
  | unit
  | arr (dom cod : Ty)

inductive Term where
  | unit
  | var (i : Nat)
  | lam (body : Term)
  | app (f a : Term)
  deriving Repr

inductive HasType : List Ty → Term → Ty → Prop where
  | unit : HasType Γ .unit .unit
  | var : Γ[i]? = some A → HasType Γ (.var i) A
  | lam : HasType (A :: Γ) b B → HasType Γ (.lam b) (.arr A B)
  | app : HasType Γ f (.arr A B) → HasType Γ a A →
      HasType Γ (.app f a) B

inductive Value where
  | unit
  | clos (body : Term) (env : List Value)
  deriving Repr

abbrev Env := List Value

inductive Eval : Env → Term → Value → Prop where
  | unit : Eval ρ .unit .unit
  | var : ρ[i]? = some v → Eval ρ (.var i) v
  | lam : Eval ρ (.lam b) (.clos b ρ)
  | app : Eval ρ f (.clos b saved) → Eval ρ a w →
      Eval (w :: saved) b v → Eval ρ (.app f a) v

/-- The arrow case uses the relation only at its two strict subtypes. -/
def Good : Ty → Value → Prop
  | .unit, v => v = .unit
  | .arr A B, .clos b ρ =>
      ∀ w, Good A w → ∃ v, Eval (w :: ρ) b v ∧ Good B v
  | .arr _ _, .unit => False

inductive GoodEnv : List Ty → Env → Prop where
  | nil : GoodEnv [] []
  | cons : Good A v → GoodEnv Γ ρ → GoodEnv (A :: Γ) (v :: ρ)

theorem good_lookup (h : GoodEnv Γ ρ) {i : Nat} (hi : Γ[i]? = some A) :
    ∃ v, ρ[i]? = some v ∧ Good A v := by
  induction h generalizing i with
  | nil => simp at hi
  | @cons T v Γ ρ hv hρ ih =>
    cases i with
    | zero =>
      simp at hi
      subst A
      exact ⟨v, rfl, hv⟩
    | succ i =>
      obtain ⟨w, hw, hg⟩ := ih (i := i) hi
      exact ⟨w, hw, hg⟩

theorem fundamental (ht : HasType Γ e A) (hρ : GoodEnv Γ ρ) :
    ∃ v, Eval ρ e v ∧ Good A v := by
  induction ht generalizing ρ with
  | unit => exact ⟨.unit, .unit, rfl⟩
  | var hi =>
    obtain ⟨v, hv, hg⟩ := good_lookup hρ hi
    exact ⟨v, .var hv, hg⟩
  | lam hb ih =>
    refine ⟨.clos _ ρ, .lam, ?_⟩
    exact fun _ hw => ih (.cons hw hρ)
  | app hf ha ihf iha =>
    obtain ⟨vf, ef, gf⟩ := ihf hρ
    obtain ⟨w, ea, gw⟩ := iha hρ
    cases vf with
    | unit => exact False.elim gf
    | clos body saved =>
      obtain ⟨v, eb, gb⟩ := gf w gw
      exact ⟨v, .app ef ea eb, gb⟩

theorem closedTerminates (h : HasType [] e A) : ∃ v, Eval [] e v := by
  obtain ⟨v, he, _⟩ := fundamental h .nil
  exact ⟨v, he⟩

theorem closedUnit (h : HasType [] e .unit) : Eval [] e .unit := by
  obtain ⟨v, he, hg⟩ := fundamental h .nil
  change v = .unit at hg
  simpa only [hg] using he

/-- The fuel bounds recursive depth, with one shared bound for the three premises of app. -/
def evalFuel : Nat → Env → Term → Option Value
  | 0, _, _ => none
  | _ + 1, _, .unit => some .unit
  | _ + 1, ρ, .var i => ρ[i]?
  | _ + 1, ρ, .lam b => some (.clos b ρ)
  | n + 1, ρ, .app f a => do
      let .clos b saved ← evalFuel n ρ f | none
      let w ← evalFuel n ρ a
      evalFuel n (w :: saved) b

theorem evalFuel_sound (h : evalFuel n ρ e = some v) : Eval ρ e v := by
  induction n generalizing ρ e v with
  | zero => simp [evalFuel] at h
  | succ n ih =>
    cases e with
    | unit => cases h; exact .unit
    | var i => exact .var h
    | lam b => cases h; exact .lam
    | app f a =>
      cases hf : evalFuel n ρ f with
      | none => simp [evalFuel, hf] at h
      | some vf =>
        cases vf with
        | unit => simp [evalFuel, hf] at h
        | clos b saved =>
          cases ha : evalFuel n ρ a with
          | none => simp [evalFuel, hf, ha] at h
          | some w =>
            have hb : evalFuel n (w :: saved) b = some v := by
              simpa [evalFuel, hf, ha] using h
            exact .app (ih hf) (ih ha) (ih hb)

theorem evalFuel_complete (h : Eval ρ e v) :
    ∃ bound, ∀ n, bound < n → evalFuel n ρ e = some v := by
  induction h with
  | unit => exact ⟨0, fun n hn => by cases n <;> simp_all [evalFuel]⟩
  | var hi =>
    exact ⟨0, fun n hn => by cases n <;> simp_all [evalFuel]⟩
  | lam => exact ⟨0, fun n hn => by cases n <;> simp_all [evalFuel]⟩
  | app hf ha hb ihf iha ihb =>
    obtain ⟨nf, ef⟩ := ihf
    obtain ⟨na, ea⟩ := iha
    obtain ⟨nb, eb⟩ := ihb
    let bound := max nf (max na nb)
    refine ⟨bound + 1, ?_⟩
    intro n hn
    cases n with
    | zero => exact False.elim (Nat.not_lt_zero _ hn)
    | succ n =>
      have hs : bound < n := Nat.lt_of_succ_lt_succ hn
      have hnf : nf < n := Nat.lt_of_le_of_lt (Nat.le_max_left ..) hs
      have rest : max na nb < n := Nat.lt_of_le_of_lt (Nat.le_max_right ..) hs
      have hna : na < n := Nat.lt_of_le_of_lt (Nat.le_max_left ..) rest
      have hnb : nb < n := Nat.lt_of_le_of_lt (Nat.le_max_right ..) rest
      simp [evalFuel, ef n hnf, ea n hna, eb n hnb]

theorem Eval.deterministic (h₁ : Eval ρ e v) (h₂ : Eval ρ e w) : v = w := by
  obtain ⟨m, hm⟩ := evalFuel_complete h₁
  obtain ⟨n, hn⟩ := evalFuel_complete h₂
  let fuel := max m n + 1
  have hmf : m < fuel := Nat.lt_succ_of_le (Nat.le_max_left ..)
  have hnf : n < fuel := Nat.lt_succ_of_le (Nat.le_max_right ..)
  exact Option.some.inj ((hm fuel hmf).symm.trans (hn fuel hnf))

theorem closedEvalFuel (h : HasType [] e A) :
    ∃ v bound, ∀ n, bound < n → evalFuel n [] e = some v := by
  obtain ⟨v, he⟩ := closedTerminates h
  obtain ⟨bound, hn⟩ := evalFuel_complete he
  exact ⟨v, bound, hn⟩

end PLDeep.M4_2
