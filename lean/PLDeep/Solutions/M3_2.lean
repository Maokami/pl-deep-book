import PLDeep.M3_2

namespace PLDeep.Solutions.M3_2
open PLDeep.M3_2

theorem oneLayer :
    unroll (.cons 4 .nil) = (Choice.right (4, NList.nil) : Layer NList) := rfl

theorem twoElements :
    fold 0 (fun _ n => n + 1) (.cons 4 (.cons 9 .nil)) = 2 := rfl

end PLDeep.Solutions.M3_2
