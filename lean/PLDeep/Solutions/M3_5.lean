import PLDeep.M3_5

namespace PLDeep.Solutions.M3_5
open PLDeep.M3_5

theorem identityAnnotation :
    synth [] (.ann identity (.arr .base .base)) = some (.arr .base .base) := rfl

theorem malformedAnnotation :
    synth [] (.ann identity .base) = none := rfl

theorem badApplication :
    synth [.base] (.app (.var 0) identity) = none := rfl

end PLDeep.Solutions.M3_5
