/-! # 매개변수성과 공짜 정리 -/
namespace PLDeep.M4_3

universe u

def RelatedFn (R : A → B → Prop) (S : C → D → Prop)
    (f : A → C) (g : B → D) : Prop :=
  ∀ a b, R a b → S (f a) (g b)

def ParamId (p : (A : Type u) → A → A) : Prop :=
  ∀ A B (R : A → B → Prop), RelatedFn R R (p A) (p B)

theorem id_param : ParamId (fun _ a => a) :=
  fun _ _ _ _ _ hab => hab

theorem onlyIdentity (p : (A : Type u) → A → A) (hp : ParamId p)
    (A : Type u) (x : A) : p A x = x := by
  let R : A → A → Prop := fun a _ => a = x
  exact hp A A R x x rfl

inductive ListRel (R : A → B → Prop) : List A → List B → Prop where
  | nil : ListRel R [] []
  | cons : R a b → ListRel R as bs → ListRel R (a :: as) (b :: bs)

def Graph (f : A → B) : A → B → Prop := fun a b => f a = b

theorem graph_list (f : A → B) (as : List A) :
    ListRel (Graph f) as (as.map f) := by
  induction as with
  | nil => exact .nil
  | cons a as ih => exact .cons rfl ih

theorem from_graph_list (h : ListRel (Graph f) as bs) : as.map f = bs := by
  induction h with
  | nil => rfl
  | @cons a b as bs hab _ ih =>
    change f a = b at hab
    simp only [List.map_cons, hab, ih]

def ParamList (p : (A : Type u) → List A → List A) : Prop :=
  ∀ A B (R : A → B → Prop),
    RelatedFn (ListRel R) (ListRel R) (p A) (p B)

theorem map_commutes (p : (A : Type u) → List A → List A) (hp : ParamList p)
    (f : A → B) (as : List A) : (p A as).map f = p B (as.map f) :=
  from_graph_list (hp A B (Graph f) as (as.map f) (graph_list f as))

theorem duplicate_param : ParamList (fun _ xs => xs.flatMap fun x => [x, x]) := by
  intro A B R as bs h
  induction h with
  | nil => exact .nil
  | cons hab _ ih => exact .cons hab (.cons hab ih)

/-- An abstract counter exports an initial state, an update, and an observation. -/
structure Counter (S : Type) where
  init : S
  tick : S → S
  read : S → Nat

def countClient (c : Counter S) : Nat → S
  | 0 => c.init
  | n + 1 => c.tick (countClient c n)

theorem counter_simulation (c : Counter S) (d : Counter T) (R : S → T → Prop)
    (hinit : R c.init d.init) (htick : RelatedFn R R c.tick d.tick)
    (hread : RelatedFn R Eq c.read d.read) (n : Nat) :
    c.read (countClient c n) = d.read (countClient d n) := by
  apply hread
  induction n with
  | zero => exact hinit
  | succ n ih => exact htick _ _ ih

end PLDeep.M4_3
