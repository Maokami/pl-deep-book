/-! # 범주론과 STLC의 해석 -/

namespace PLDeep.M6_1

universe u v

structure Category where
  Obj : Type u
  Hom : Obj → Obj → Type v
  id : (A : Obj) → Hom A A
  comp : {A B C : Obj} → Hom B C → Hom A B → Hom A C
  id_comp : ∀ {A B} (f : Hom A B), comp (id B) f = f
  comp_id : ∀ {A B} (f : Hom A B), comp f (id A) = f
  assoc : ∀ {A B C D} (h : Hom C D) (g : Hom B C) (f : Hom A B),
    comp h (comp g f) = comp (comp h g) f

structure Product (K : Category) (A B : K.Obj) where
  obj : K.Obj
  fst : K.Hom obj A
  snd : K.Hom obj B
  lift : ∀ {X}, K.Hom X A → K.Hom X B → K.Hom X obj
  fst_lift : ∀ {X} (f : K.Hom X A) (g : K.Hom X B), K.comp fst (lift f g) = f
  snd_lift : ∀ {X} (f : K.Hom X A) (g : K.Hom X B), K.comp snd (lift f g) = g
  unique : ∀ {X} (h : K.Hom X obj) (f : K.Hom X A) (g : K.Hom X B),
    K.comp fst h = f → K.comp snd h = g → h = lift f g

def types : Category where
  Obj := Type u
  Hom A B := A → B
  id _ a := a
  comp g f a := g (f a)
  id_comp _ := rfl
  comp_id _ := rfl
  assoc _ _ _ := rfl

def typeProduct (A B : Type u) : Product types A B where
  obj := A × B
  fst := Prod.fst
  snd := Prod.snd
  lift f g x := (f x, g x)
  fst_lift _ _ := rfl
  snd_lift _ _ := rfl
  unique h f g hf hg := by
    funext x
    have left : (h x).1 = f x := congrFun hf x
    have right : (h x).2 = g x := congrFun hg x
    exact Prod.ext left right

theorem productEta {K : Category} {A B : K.Obj} (P : Product K A B)
    {X : K.Obj} (h : K.Hom X P.obj) :
    P.lift (K.comp P.fst h) (K.comp P.snd h) = h :=
  (P.unique h _ _ rfl rfl).symm

theorem liftComp {K : Category} {A B X Y : K.Obj} (P : Product K A B)
    (f : K.Hom X A) (g : K.Hom X B) (k : K.Hom Y X) :
    K.comp (P.lift f g) k = P.lift (K.comp f k) (K.comp g k) := by
  apply P.unique
  · rw [K.assoc, P.fst_lift]
  · rw [K.assoc, P.snd_lift]

def curry (f : X × A → B) : X → A → B := fun x a => f (x, a)

def uncurry (g : X → A → B) : X × A → B := fun p => g p.1 p.2

theorem curryInverses (f : X × A → B) (g : X → A → B) :
    uncurry (curry f) = f ∧ curry (uncurry g) = g :=
  ⟨rfl, rfl⟩

theorem yonedaTypes (transform : (X : Type u) → (A → X) → X)
    (naturality : ∀ (X Y : Type u) (f : A → X) (k : X → Y),
      transform Y (fun a => k (f a)) = k (transform X f))
    (X : Type u) (f : A → X) :
    transform X f = f (transform A id) :=
  naturality A X id f

end PLDeep.M6_1
