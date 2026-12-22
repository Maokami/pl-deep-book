/-! # 수학적 추론·집합·관계·함수 -/

namespace PLDeep.W01

abbrev Pred (α : Type) := α → Prop
abbrev Rel (α β : Type) := α → β → Prop

def Subset (s t : Pred α) : Prop :=
  ∀ ⦃a⦄, s a → t a

def Image (f : α → β) (s : Pred α) : Pred β :=
  fun b => ∃ a, s a ∧ f a = b

def Preimage (f : α → β) (t : Pred β) : Pred α :=
  fun a => t (f a)

theorem image_subset_iff (f : α → β) (s : Pred α) (t : Pred β) :
    Subset (Image f s) t ↔ Subset s (Preimage f t) := by
  constructor
  · intro h a member
    exact h ⟨a, member, rfl⟩
  · intro h b member
    obtain ⟨a, sa, eq⟩ := member
    rw [← eq]
    exact h sa

def Graph (f : α → β) : Rel α β :=
  fun a b => f a = b

def Compose (r : Rel α β) (s : Rel β γ) : Rel α γ :=
  fun a c => ∃ b, r a b ∧ s b c

theorem compose_graph (f : α → β) (g : β → γ) (a : α) (c : γ) :
    Compose (Graph f) (Graph g) a c ↔ Graph (g ∘ f) a c := by
  constructor
  · intro ⟨b, first, second⟩
    change f a = b at first
    change g b = c at second
    change g (f a) = c
    exact (congrArg g first).trans second
  · intro result
    exact ⟨f a, rfl, result⟩

def Total (r : Rel α β) : Prop :=
  ∀ a, ∃ b, r a b

def SingleValued (r : Rel α β) : Prop :=
  ∀ ⦃a b c⦄, r a b → r a c → b = c

theorem graph_total (f : α → β) : Total (Graph f) :=
  fun a => ⟨f a, rfl⟩

theorem graph_singleValued (f : α → β) : SingleValued (Graph f) := by
  intro a b c first second
  exact first.symm.trans second

def kernel (f : α → β) : Rel α α :=
  fun a b => f a = f b

theorem kernel_equivalence (f : α → β) : Equivalence (kernel f) :=
  ⟨fun _ => rfl, fun h => h.symm, fun h₁ h₂ => h₁.trans h₂⟩

theorem classOverlap {r : Rel α α} (eqv : Equivalence r)
    (left : r a x) (right : r b x) : r a b :=
  eqv.trans left (eqv.symm right)

theorem sameClass {r : Rel α α} (eqv : Equivalence r) (related : r a b) (x : α) :
    r a x ↔ r b x :=
  ⟨fun h => eqv.trans (eqv.symm related) h, fun h => eqv.trans related h⟩

def sameParity : Rel Nat Nat := kernel (fun n => n % 2)

theorem parityExample : sameParity 3 7 ∧ ¬ sameParity 3 8 := by
  change 3 % 2 = 7 % 2 ∧ ¬ (3 % 2 = 8 % 2)
  decide

end PLDeep.W01
