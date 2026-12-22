/-! # 명제 논리와 자연연역 -/

namespace PLDeep.W03

inductive Form where
  | atom : Nat → Form
  | bot : Form
  | and : Form → Form → Form
  | or : Form → Form → Form
  | imp : Form → Form → Form

abbrev Context := List Form

def neg (A : Form) : Form := .imp A .bot

inductive Derives : Context → Form → Prop where
  | hyp : A ∈ Γ → Derives Γ A
  | andI : Derives Γ A → Derives Γ B → Derives Γ (.and A B)
  | andL : Derives Γ (.and A B) → Derives Γ A
  | andR : Derives Γ (.and A B) → Derives Γ B
  | orL : Derives Γ A → Derives Γ (.or A B)
  | orR : Derives Γ B → Derives Γ (.or A B)
  | orE : Derives Γ (.or A B) → Derives (A :: Γ) C →
      Derives (B :: Γ) C → Derives Γ C
  | impI : Derives (A :: Γ) B → Derives Γ (.imp A B)
  | impE : Derives Γ (.imp A B) → Derives Γ A → Derives Γ B
  | botE : Derives Γ .bot → Derives Γ A

theorem swapAnd (A B : Form) : Derives [] (.imp (.and A B) (.and B A)) := by
  apply Derives.impI
  have pair : Derives [.and A B] (.and A B) :=
    Derives.hyp (List.Mem.head _)
  exact Derives.andI (Derives.andR pair) (Derives.andL pair)

theorem changeContext (proof : Derives Γ A)
    (includes : ∀ {B}, B ∈ Γ → B ∈ Δ) : Derives Δ A := by
  induction proof generalizing Δ with
  | hyp member => exact .hyp (includes member)
  | andI _ _ left right => exact .andI (left includes) (right includes)
  | andL _ ih => exact .andL (ih includes)
  | andR _ ih => exact .andR (ih includes)
  | orL _ ih => exact .orL (ih includes)
  | orR _ ih => exact .orR (ih includes)
  | orE _ _ _ major left right =>
      refine .orE (major includes) (left ?_) (right ?_)
      · intro _ member
        cases member with
        | head => exact List.Mem.head _
        | tail _ old => exact List.Mem.tail _ (includes old)
      · intro _ member
        cases member with
        | head => exact List.Mem.head _
        | tail _ old => exact List.Mem.tail _ (includes old)
  | impI _ ih =>
      apply Derives.impI
      apply ih
      intro _ member
      cases member with
      | head => exact List.Mem.head _
      | tail _ old => exact List.Mem.tail _ (includes old)
  | impE _ _ major minor => exact .impE (major includes) (minor includes)
  | botE _ ih => exact .botE (ih includes)

theorem weaken (proof : Derives Γ A) : Derives (B :: Γ) A :=
  changeContext proof (fun member => List.Mem.tail _ member)

theorem expandImp (proof : Derives Γ (.imp A B)) : Derives Γ (.imp A B) :=
  .impI (.impE (weaken proof) (.hyp (List.Mem.head _)))

theorem expandOr (proof : Derives Γ (.or A B)) : Derives Γ (.or A B) :=
  .orE proof (.orL (.hyp (List.Mem.head _))) (.orR (.hyp (List.Mem.head _)))

end PLDeep.W03
