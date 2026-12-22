/-! # ITrees와 상호작용 의미론 -/

namespace PLDeep.TB4

inductive View (S : Type) where
  | ret (n : Nat)
  | tau (next : S)
  | read (resume : Bool → S)
  | write (n : Nat) (next : S)

inductive Prefix where
  | cut
  | ret (n : Nat)
  | tau (next : Prefix)
  | read (no yes : Prefix)
  | write (n : Nat) (next : Prefix)
  deriving DecidableEq, Repr

def observe (step : S → View S) : Nat → S → Prefix
  | 0, _ => .cut
  | n + 1, s =>
    match step s with
    | .ret v => .ret v
    | .tau t => .tau (observe step n t)
    | .read k => .read (observe step n (k false)) (observe step n (k true))
    | .write v t => .write v (observe step n t)

def truncate : Nat → Prefix → Prefix
  | 0, _ => .cut
  | _ + 1, .cut => .cut
  | _ + 1, .ret v => .ret v
  | n + 1, .tau p => .tau (truncate n p)
  | n + 1, .read p q => .read (truncate n p) (truncate n q)
  | n + 1, .write v p => .write v (truncate n p)

theorem prefixCoherent (step : S → View S) (m n : Nat) (le : m ≤ n) (s : S) :
    truncate m (observe step n s) = observe step m s := by
  induction m generalizing n s with
  | zero => rfl
  | succ m ih =>
    cases n with
    | zero => omega
    | succ n =>
      have hn := Nat.le_of_succ_le_succ le
      cases hs : step s <;> simp [observe, hs, truncate, ih n hn]

def echo : Nat → View Nat
  | 0 => .read (fun b => if b then 2 else 1)
  | 1 => .write 0 3
  | 2 => .write 1 3
  | _ + 3 => .ret 0

theorem echoPrefix :
    observe echo 2 0 = .read (.write 0 .cut) (.write 1 .cut) := rfl

def spin (_ : Unit) : View Unit := .tau ()

theorem spinDepth (n : Nat) :
    observe spin (n + 1) () = .tau (observe spin n ()) := rfl

end PLDeep.TB4
