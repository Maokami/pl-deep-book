import PLDeep.W03

namespace PLDeep.W06

open W03

abbrev Valuation := Nat → Bool

def eval (v : Valuation) : Form → Bool
  | .atom n => v n
  | .bot => false
  | .and A B => eval v A && eval v B
  | .or A B => eval v A || eval v B
  | .imp A B => ! (eval v A) || eval v B

def Satisfies (v : Valuation) (Γ : Context) : Prop :=
  ∀ {A}, A ∈ Γ → eval v A = true

theorem extendSatisfies (ctx : Satisfies v Γ) (prem : eval v A = true) :
    Satisfies v (A :: Γ) := by
  intro B member
  cases member with
  | head => exact prem
  | tail _ old => exact ctx old

theorem andComponents (h : eval v (.and A B) = true) :
    eval v A = true ∧ eval v B = true := by
  simpa only [eval, Bool.and_eq_true] using h

theorem orComponents (h : eval v (.or A B) = true) :
    eval v A = true ∨ eval v B = true := by
  simpa only [eval, Bool.or_eq_true] using h

theorem sound (v : Valuation) (proof : Derives Γ A) (ctx : Satisfies v Γ) :
    eval v A = true := by
  induction proof with
  | hyp member => exact ctx member
  | andI _ _ left right => simp [eval, left ctx, right ctx]
  | andL _ ih => exact (andComponents (ih ctx)).1
  | andR _ ih => exact (andComponents (ih ctx)).2
  | orL _ ih => simp [eval, ih ctx]
  | orR _ ih => simp [eval, ih ctx]
  | orE _ _ _ major left right =>
      cases orComponents (major ctx) with
      | inl a => exact left (extendSatisfies ctx a)
      | inr b => exact right (extendSatisfies ctx b)
  | @impI A Γ B _ ih =>
      cases h : eval v A with
      | false => simp [eval, h]
      | true => simp [eval, h, ih (extendSatisfies ctx h)]
  | impE _ _ major minor =>
      simpa [eval, minor ctx] using major ctx
  | botE _ ih =>
      have impossible : false = true := ih ctx
      cases impossible

theorem refuteByValuation (ctx : Satisfies v Γ) (counter : eval v A = false) :
    ¬ Derives Γ A := by
  intro proof
  have impossible : false = true := counter.symm.trans (sound v proof ctx)
  cases impossible

theorem excludedMiddleTrue (v : Valuation) (n : Nat) :
    eval v (.or (.atom n) (neg (.atom n))) = true := by
  cases h : v n <;> simp [eval, neg, h]

inductive Seq : Context → Form → Prop where
  | init : A ∈ Γ → Seq Γ A
  | weak : Seq Γ C → Seq (A :: Γ) C
  | andR : Seq Γ A → Seq Γ B → Seq Γ (.and A B)
  | andL : Seq (A :: B :: Γ) C → Seq (.and A B :: Γ) C
  | orR₁ : Seq Γ A → Seq Γ (.or A B)
  | orR₂ : Seq Γ B → Seq Γ (.or A B)
  | orL : Seq (A :: Γ) C → Seq (B :: Γ) C → Seq (.or A B :: Γ) C
  | impR : Seq (A :: Γ) B → Seq Γ (.imp A B)
  | impL : Seq Γ A → Seq (B :: Γ) C → Seq (.imp A B :: Γ) C
  | botL : Seq (.bot :: Γ) C

theorem seqAndSwap (A B : Form) : Seq [.and A B] (.and B A) :=
  .andL (.andR
    (.init (List.Mem.tail _ (List.Mem.head _)))
    (.init (List.Mem.head _)))

theorem reducePrincipalAnd
    (left : Seq Γ A) (right : Seq Γ B) (body : Seq (A :: B :: Γ) C)
    (cutA : Seq (B :: Γ) A → Seq (A :: B :: Γ) C → Seq (B :: Γ) C)
    (cutB : Seq Γ B → Seq (B :: Γ) C → Seq Γ C) :
    Seq Γ C :=
  cutB right (cutA (.weak left) body)

theorem reducePrincipalImp
    (body : Seq (A :: Γ) B) (argument : Seq Γ A) (use : Seq (B :: Γ) C)
    (cutA : Seq Γ A → Seq (A :: Γ) B → Seq Γ B)
    (cutB : Seq Γ B → Seq (B :: Γ) C → Seq Γ C) :
    Seq Γ C :=
  cutB (cutA argument body) use

theorem reducePrincipalOrLeft
    (value : Seq Γ A) (left : Seq (A :: Γ) C)
    (cutA : Seq Γ A → Seq (A :: Γ) C → Seq Γ C) :
    Seq Γ C :=
  cutA value left

theorem reducePrincipalOrRight
    (value : Seq Γ B) (right : Seq (B :: Γ) C)
    (cutB : Seq Γ B → Seq (B :: Γ) C → Seq Γ C) :
    Seq Γ C :=
  cutB value right

theorem seqSound (v : Valuation) (proof : Seq Γ A) (ctx : Satisfies v Γ) :
    eval v A = true := by
  induction proof with
  | init member => exact ctx member
  | weak _ ih => exact ih (fun m => ctx (List.Mem.tail _ m))
  | andR _ _ left right => simp [eval, left ctx, right ctx]
  | andL _ ih =>
      have pair := andComponents (ctx (List.Mem.head _))
      have tail : Satisfies v _ := fun m => ctx (List.Mem.tail _ m)
      exact ih (extendSatisfies (extendSatisfies tail pair.2) pair.1)
  | orR₁ _ ih => simp [eval, ih ctx]
  | orR₂ _ ih => simp [eval, ih ctx]
  | orL _ _ left right =>
      have sum := orComponents (ctx (List.Mem.head _))
      have tail : Satisfies v _ := fun m => ctx (List.Mem.tail _ m)
      cases sum with
      | inl a => exact left (extendSatisfies tail a)
      | inr b => exact right (extendSatisfies tail b)
  | @impR A Γ B _ ih =>
      cases h : eval v A with
      | false => simp [eval, h]
      | true => simp [eval, h, ih (extendSatisfies ctx h)]
  | impL _ _ argument use =>
      have tail : Satisfies v _ := fun m => ctx (List.Mem.tail _ m)
      have ante := argument tail
      have arrow := ctx (List.Mem.head _)
      have consequent := by simpa [eval, ante] using arrow
      exact use (extendSatisfies tail consequent)
  | botL =>
      have impossible : false = true := ctx (List.Mem.head _)
      cases impossible

end PLDeep.W06
