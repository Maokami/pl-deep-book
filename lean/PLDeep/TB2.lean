/-! # 표시 의미론과 효과 심화 -/

namespace PLDeep.TB2

inductive Prog where
  | ret (n : Nat)
  | emit (label : Nat) (next : Prog)
  | fail

abbrev Observation := List Nat × Option Nat

def denote : Prog → Observation
  | .ret n => ([], some n)
  | .emit a p =>
    let (trace, result) := denote p
    (a :: trace, result)
  | .fail => ([], none)

inductive Eval : Prog → Observation → Prop where
  | ret : Eval (.ret n) ([], some n)
  | fail : Eval .fail ([], none)
  | emit : Eval p (trace, result) → Eval (.emit a p) (a :: trace, result)

theorem sound {p o} (h : Eval p o) : denote p = o := by
  induction h with
  | ret | fail => rfl
  | emit _ ih => simp [denote, ih]

theorem complete (p : Prog) : Eval p (denote p) := by
  induction p with
  | ret _ => exact .ret
  | fail => exact .fail
  | emit a p ih =>
    cases eq : denote p with
    | mk trace result =>
      rw [eq] at ih
      simpa [denote, eq] using (Eval.emit (a := a) ih)

theorem adequate (p : Prog) (o : Observation) : Eval p o ↔ denote p = o :=
  ⟨sound, fun h => h ▸ complete p⟩

def Seq : Prog → (Nat → Prog) → Prog
  | .ret n, k => k n
  | .fail, _ => .fail
  | .emit a p, k => .emit a (Seq p k)

def bindObs (o : Observation) (k : Nat → Observation) : Observation :=
  match o with
  | (trace, none) => (trace, none)
  | (trace, some n) => (trace ++ (k n).1, (k n).2)

theorem compositional (p : Prog) (k : Nat → Prog) :
    denote (Seq p k) = bindObs (denote p) (fun n => denote (k n)) := by
  induction p with
  | ret n => cases denote (k n) <;> rfl
  | fail => rfl
  | emit a p ih =>
    change (let (tr, v) := denote (Seq p k); (a :: tr, v)) =
      bindObs (let (tr, v) := denote p; (a :: tr, v)) (fun n => denote (k n))
    rw [ih]
    cases denote p with
    | mk trace result => cases result <;> rfl

end PLDeep.TB2
