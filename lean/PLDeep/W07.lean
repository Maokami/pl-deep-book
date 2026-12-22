/-! # 계산 가능성과 결정 가능성 -/

namespace PLDeep.W07

structure State where
  reg : Nat → Nat
  flag : Bool

inductive Cmd where
  | skip
  | inc : Nat → Cmd
  | dec : Nat → Cmd
  | isZero : Nat → Cmd
  | set : Bool → Cmd
  | seq : Cmd → Cmd → Cmd
  | branch : Cmd → Cmd → Cmd
  | loop : Nat → Cmd → Cmd

def initial (input : Nat) : State :=
  ⟨fun i => if i = 0 then input else 0, false⟩

def write (s : State) (reg value : Nat) : State :=
  { s with reg := fun i => if i = reg then value else s.reg i }

theorem read_write_same (s : State) (reg value : Nat) :
    (write s reg value).reg reg = value := by
  simp [write]

inductive Run : Cmd → State → State → Prop where
  | skip : Run .skip s s
  | inc : Run (.inc i) s (write s i (s.reg i + 1))
  | dec : Run (.dec i) s (write s i (s.reg i - 1))
  | isZero : Run (.isZero i) s { s with flag := s.reg i == 0 }
  | set : Run (.set b) s { s with flag := b }
  | seq : Run p s u → Run q u t → Run (.seq p q) s t
  | branchTrue : s.flag = true → Run p s t → Run (.branch p q) s t
  | branchFalse : s.flag = false → Run q s t → Run (.branch p q) s t
  | loopZero : s.reg i = 0 → Run (.loop i body) s s
  | loopStep : 0 < s.reg i → Run body s u →
      Run (.loop i body) u t → Run (.loop i body) s t

def Halts (p : Cmd) (input : Nat) : Prop :=
  ∃ result, Run p (initial input) result

theorem runDeterministic (first : Run p s a) (second : Run p s b) : a = b := by
  induction first generalizing b with
  | skip => cases second; rfl
  | inc => cases second; rfl
  | dec => cases second; rfl
  | isZero => cases second; rfl
  | set => cases second; rfl
  | seq _ _ ihFirst ihSecond =>
      cases second with
      | seq mid out => cases ihFirst mid; exact ihSecond out
  | branchTrue h _ ih =>
      cases second with
      | branchTrue _ run => exact ih run
      | branchFalse no _ => simp [h] at no
  | branchFalse h _ ih =>
      cases second with
      | branchTrue yes _ => simp [h] at yes
      | branchFalse _ run => exact ih run
  | loopZero zero =>
      cases second with
      | loopZero _ => rfl
      | loopStep positive _ _ => omega
  | loopStep positive _ _ ihBody ihLoop =>
      cases second with
      | loopZero zero => omega
      | loopStep _ mid out => cases ihBody mid; exact ihLoop out

def runFuel : Nat → Cmd → State → Option State
  | 0, _, _ => none
  | fuel + 1, cmd, s =>
      match cmd with
      | .skip => some s
      | .inc i => some (write s i (s.reg i + 1))
      | .dec i => some (write s i (s.reg i - 1))
      | .isZero i => some { s with flag := s.reg i == 0 }
      | .set b => some { s with flag := b }
      | .seq p q => (runFuel fuel p s).bind (runFuel fuel q)
      | .branch p q => if s.flag then runFuel fuel p s else runFuel fuel q s
      | .loop i body =>
          if s.reg i = 0 then some s
          else (runFuel fuel body s).bind (runFuel fuel (.loop i body))

theorem runFuel_sound (h : runFuel fuel p s = some t) : Run p s t := by
  induction fuel generalizing p s t with
  | zero => simp [runFuel] at h
  | succ fuel ih =>
      cases p with
      | skip => cases h; exact .skip
      | inc => cases h; exact .inc
      | dec => cases h; exact .dec
      | isZero => cases h; exact .isZero
      | set b => cases h; exact .set
      | seq p q =>
          simp only [runFuel, Option.bind_eq_some_iff] at h
          obtain ⟨mid, first, second⟩ := h
          exact .seq (ih first) (ih second)
      | branch p q =>
          cases flag : s.flag with
          | false =>
              simp [runFuel, flag] at h
              exact .branchFalse flag (ih h)
          | true =>
              simp [runFuel, flag] at h
              exact .branchTrue flag (ih h)
      | loop i body =>
          by_cases zero : s.reg i = 0
          · simp [runFuel, zero] at h
            cases h
            exact .loopZero zero
          · simp only [runFuel, ite_eq_right zero, Option.bind_eq_some_iff] at h
            obtain ⟨mid, first, second⟩ := h
            exact .loopStep (by omega) (ih first) (ih second)

theorem runFuel_complete (run : Run p s t) :
    ∃ bound, ∀ extra, runFuel (bound + extra) p s = some t := by
  induction run with
  | skip => exact ⟨1, fun k => by cases k <;> rfl⟩
  | inc => exact ⟨1, fun k => by cases k <;> rfl⟩
  | dec => exact ⟨1, fun k => by cases k <;> rfl⟩
  | isZero => exact ⟨1, fun k => by cases k <;> rfl⟩
  | set => exact ⟨1, fun k => by cases k <;> rfl⟩
  | @seq p s u q t _ _ ihFirst ihSecond =>
      obtain ⟨l, enoughLeft⟩ := ihFirst
      obtain ⟨r, enoughRight⟩ := ihSecond
      refine ⟨l + r + 1, fun extra => ?_⟩
      have left := enoughLeft (r + extra)
      have right := enoughRight (l + extra)
      rw [show l + (r + extra) = l + r + extra by omega] at left
      rw [show r + (l + extra) = l + r + extra by omega] at right
      rw [show l + r + 1 + extra = (l + r + extra) + 1 by omega]
      simp [runFuel, left, right]
  | branchTrue flag _ ih | branchFalse flag _ ih =>
      obtain ⟨n, enough⟩ := ih
      refine ⟨n + 1, fun extra => ?_⟩
      rw [show n + 1 + extra = (n + extra) + 1 by omega]
      simp [runFuel, flag, enough extra]
  | loopZero zero =>
      refine ⟨1, fun extra => ?_⟩
      rw [show 1 + extra = extra + 1 by omega]
      simp [runFuel, zero]
  | loopStep positive _ _ ihBody ihLoop =>
      obtain ⟨l, enoughBody⟩ := ihBody
      obtain ⟨r, enoughLoop⟩ := ihLoop
      refine ⟨l + r + 1, fun extra => ?_⟩
      have body := enoughBody (r + extra)
      have loop := enoughLoop (l + extra)
      rw [show l + (r + extra) = l + r + extra by omega] at body
      rw [show r + (l + extra) = l + r + extra by omega] at loop
      rw [show l + r + 1 + extra = (l + r + extra) + 1 by omega]
      simp [runFuel, Nat.ne_of_gt positive, body, loop]

theorem halts_iff_fuel (p : Cmd) (input : Nat) :
    Halts p input ↔ ∃ fuel result, runFuel fuel p (initial input) = some result := by
  constructor
  · intro ⟨result, run⟩
    obtain ⟨bound, enough⟩ := runFuel_complete run
    exact ⟨bound, result, enough 0⟩
  · intro ⟨_, result, success⟩
    exact ⟨result, runFuel_sound success⟩

def countdown : Cmd := .loop 0 (.dec 0)

theorem countdown_two : runFuel 3 countdown (initial 2) = some (write (write (initial 2) 0 1) 0 0) :=
  rfl

def spin : Cmd := .loop 0 .skip

theorem spin_only_at_zero (run : Run spin s t) : s.reg 0 = 0 := by
  have property : ∀ {cmd : Cmd} {start finish : State},
      Run cmd start finish → cmd = spin → start.reg 0 = 0 := by
    intro cmd start finish path
    induction path with
    | loopZero zero =>
        intro eq
        change Cmd.loop _ _ = Cmd.loop 0 .skip at eq
        cases eq
        exact zero
    | loopStep _ first _ _ ih =>
        intro eq
        change Cmd.loop _ _ = Cmd.loop 0 .skip at eq
        cases eq
        cases first
        exact ih rfl
    | skip | inc | dec | isZero | set | seq | branchTrue | branchFalse =>
        intro eq
        cases eq
  exact property run rfl

end PLDeep.W07
