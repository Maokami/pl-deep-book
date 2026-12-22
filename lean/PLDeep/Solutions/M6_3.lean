import PLDeep.M6_3

namespace PLDeep.Solutions.M6_3

open PLDeep.M6_3

theorem getPut (σ : Type) : stateBind (get : State σ σ) put = statePure () := rfl

end PLDeep.Solutions.M6_3
