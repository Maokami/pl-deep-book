import PLDeep.M5_1

/-! # 우주·귀납 타입·제거자 -/
namespace PLDeep.M5_3

universe u v

open PLDeep.M5_1

def productLevel (i j : Nat) : Nat := max i j
def universeType (i : Nat) : Expr := .univ (i + 1)

theorem universe_not_its_own_type (i : Nat) : universeType i ≠ .univ i := by
  intro h
  injection h with eq
  exact Nat.succ_ne_self i eq

theorem max_bounds (i j : Nat) :
    i ≤ productLevel i j ∧ j ≤ productLevel i j :=
  ⟨Nat.le_max_left .., Nat.le_max_right ..⟩

inductive Tree (A : Type u) : Type u where
  | leaf (value : A)
  | node (left right : Tree A)

def Tree.fold (leaf : A → B) (node : B → B → B) : Tree A → B
  | .leaf a => leaf a
  | .node l r => node (fold leaf node l) (fold leaf node r)

def Tree.leaves : Tree A → Nat := Tree.fold (fun _ => 1) Nat.add

def Tree.mirror : Tree A → Tree A :=
  Tree.fold Tree.leaf (fun l r => .node r l)

theorem Tree.mirror_leaves (t : Tree A) : t.mirror.leaves = t.leaves := by
  induction t with
  | leaf a => rfl
  | node l r ihl ihr =>
    change r.mirror.leaves + l.mirror.leaves = l.leaves + r.leaves
    rw [ihr, ihl, Nat.add_comm]

inductive Vec (A : Type u) : Nat → Type u where
  | nil : Vec A 0
  | cons (head : A) (tail : Vec A n) : Vec A (n + 1)

def Vec.head : Vec A (n + 1) → A
  | .cons a _ => a

theorem Vec.head_cons (a : A) (xs : Vec A n) : (Vec.cons a xs).head = a := rfl

#check @Tree.rec
#check @Vec.rec
#check (Type u : Type (u + 1))
#check (∀ (_ : Type u), True)

end PLDeep.M5_3
