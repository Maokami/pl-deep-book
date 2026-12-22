import PLDeep.W07

namespace PLDeep.W08

open W07

def unary (n : Nat) : List Bool :=
  List.replicate n true ++ [false]

def bits : Cmd → List Bool
  | .skip => [false, false, false, false]
  | .inc i => [false, false, false, true] ++ unary i
  | .dec i => [false, false, true, false] ++ unary i
  | .isZero i => [false, false, true, true] ++ unary i
  | .set false => [false, true, false, false]
  | .set true => [false, true, false, true]
  | .seq p q => [false, true, true, false] ++ bits p ++ bits q
  | .branch p q => [false, true, true, true] ++ bits p ++ bits q
  | .loop i body => [true, false, false, false] ++ unary i ++ bits body

def pack : List Bool → Nat
  | [] => 1
  | b :: rest => 2 * pack rest + if b then 1 else 0

def code (p : Cmd) : Nat := pack (bits p)

def diverge : Cmd := .seq (.inc 0) spin

theorem diverge_no_run (run : Run diverge s t) : False := by
  cases run with
  | seq inc loop =>
      cases inc
      have zero := spin_only_at_zero loop
      rw [read_write_same] at zero
      omega

def diagonal (tester : Cmd) : Cmd :=
  .seq tester (.branch diverge .skip)

def DiagonalDecider (tester : Cmd) : Prop :=
  ∀ p, ∃ result, Run tester (initial (code p)) result ∧
    (result.flag = true ↔ Halts p (code p))

theorem diagonal_halts_iff (run : Run tester (initial input) result) :
    Halts (diagonal tester) input ↔ result.flag = false := by
  constructor
  · intro ⟨_, whole⟩
    cases whole with
    | seq first choice =>
        cases runDeterministic first run
        cases choice with
        | branchTrue _ loop => exact False.elim (diverge_no_run loop)
        | branchFalse flag _ => exact flag
  · intro flag
    exact ⟨result, .seq run (.branchFalse flag .skip)⟩

theorem noDiagonalDecider : ¬ ∃ tester, DiagonalDecider tester := by
  intro ⟨tester, correct⟩
  let d := diagonal tester
  obtain ⟨result, run, spec⟩ := correct d
  have flips : Halts d (code d) ↔ result.flag = false :=
    diagonal_halts_iff run
  cases flag : result.flag with
  | false =>
      have halt := flips.mpr flag
      have saysYes := spec.mpr halt
      simp [flag] at saysYes
  | true =>
      have halt := spec.mp flag
      have saysNo := flips.mp halt
      simp [flag] at saysNo

def regs (a b c : Nat) : State :=
  ⟨fun i => if i = 0 then a else if i = 1 then b else if i = 2 then c else 0, false⟩

theorem regs_initial (a : Nat) : regs a 0 0 = initial a := by
  unfold regs initial
  congr
  funext i
  by_cases h : i = 0 <;> simp [h]

theorem writeReg0 (a b c v : Nat) :
    write (regs a b c) 0 v = regs v b c := by
  simp only [write, regs]
  congr
  funext i
  by_cases h : i = 0 <;> simp [h]

theorem writeReg1 (a b c v : Nat) :
    write (regs a b c) 1 v = regs a v c := by
  simp only [write, regs]
  congr
  funext i
  by_cases h0 : i = 0 <;> by_cases h1 : i = 1 <;> simp_all

theorem writeReg2 (a b c v : Nat) :
    write (regs a b c) 2 v = regs a b v := by
  simp only [write, regs]
  congr
  funext i
  by_cases h0 : i = 0 <;> by_cases h1 : i = 1 <;> by_cases h2 : i = 2 <;> simp_all

def copyOut : Cmd :=
  .loop 0 (.seq (.dec 0) (.seq (.inc 1) (.inc 2)))

def restore : Cmd :=
  .loop 2 (.seq (.dec 2) (.inc 0))

theorem copyOut_runs (a b c : Nat) :
    Run copyOut (regs a b c) (regs 0 (b + a) (c + a)) := by
  induction a generalizing b c with
  | zero => exact .loopZero rfl
  | succ a ih =>
      have subtract : Run (.dec 0) (regs (a + 1) b c) (regs a b c) := by
        simpa [show (regs (a + 1) b c).reg 0 - 1 = a by rfl, writeReg0]
          using (Run.dec (s := regs (a + 1) b c) (i := 0))
      have addOne : Run (.inc 1) (regs a b c) (regs a (b + 1) c) := by
        simpa [show (regs a b c).reg 1 = b by rfl, writeReg1]
          using (Run.inc (s := regs a b c) (i := 1))
      have addTwo : Run (.inc 2) (regs a (b + 1) c) (regs a (b + 1) (c + 1)) := by
        simpa [show (regs a (b + 1) c).reg 2 = c by rfl, writeReg2]
          using (Run.inc (s := regs a (b + 1) c) (i := 2))
      have tail := ih (b + 1) (c + 1)
      rw [show b + 1 + a = b + (a + 1) by omega,
        show c + 1 + a = c + (a + 1) by omega] at tail
      exact .loopStep (Nat.zero_lt_succ a) (.seq subtract (.seq addOne addTwo)) tail

theorem restore_runs (a b c : Nat) :
    Run restore (regs a b c) (regs (a + c) b 0) := by
  induction c generalizing a with
  | zero => exact .loopZero rfl
  | succ c ih =>
      have subtract : Run (.dec 2) (regs a b (c + 1)) (regs a b c) := by
        simpa [show (regs a b (c + 1)).reg 2 - 1 = c by rfl, writeReg2]
          using (Run.dec (s := regs a b (c + 1)) (i := 2))
      have addZero : Run (.inc 0) (regs a b c) (regs (a + 1) b c) := by
        simpa [show (regs a b c).reg 0 = a by rfl, writeReg0]
          using (Run.inc (s := regs a b c) (i := 0))
      have tail := ih (a + 1)
      rw [show a + 1 + c = a + (c + 1) by omega] at tail
      exact .loopStep (Nat.zero_lt_succ c) (.seq subtract addZero) tail

def duplicateInput : Cmd := .seq copyOut restore

theorem duplicateInput_runs (n : Nat) :
    Run duplicateInput (initial n) (regs n n 0) := by
  rw [← regs_initial n]
  have first : Run copyOut (regs n 0 0) (regs 0 n n) := by
    simpa using copyOut_runs n 0 0
  have second : Run restore (regs 0 n n) (regs n n 0) := by
    simpa using restore_runs 0 n n
  exact .seq first second

def HaltingDecider (tester : Cmd) : Prop :=
  ∀ p input, ∃ result, Run tester (regs (code p) input 0) result ∧
    (result.flag = true ↔ Halts p input)

theorem noHaltingDecider : ¬ ∃ tester, HaltingDecider tester := by
  intro ⟨tester, correct⟩
  apply noDiagonalDecider
  refine ⟨.seq duplicateInput tester, fun p => ?_⟩
  obtain ⟨result, run, spec⟩ := correct p (code p)
  exact ⟨result, .seq (duplicateInput_runs (code p)) run, spec⟩

end PLDeep.W08
