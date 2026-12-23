import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CANAIS_DA_APROVACAO, type CanalDaAprovacao, type ComoAprovou } from "@/domain/orcamentos/como-aprovou";

/** Os dois campos de quem registra a aprovação no lugar do cliente. */
export function CamposComoAprovou({ valor, aoMudar }: { valor: ComoAprovou; aoMudar: (v: ComoAprovou) => void }) {
  return (
    <div className="space-y-3" data-testid="como-aprovou">
      <div className="space-y-1.5">
        <Label htmlFor="canal-da-aprovacao" className="text-base">
          Por onde o cliente aprovou? *
        </Label>
        <Select value={valor.canal ?? ""} onValueChange={(v) => aoMudar({ ...valor, canal: v as CanalDaAprovacao })}>
          <SelectTrigger id="canal-da-aprovacao" className="h-11 text-base">
            <SelectValue placeholder="Escolha" />
          </SelectTrigger>
          <SelectContent>
            {CANAIS_DA_APROVACAO.map((c) => (
              <SelectItem key={c.valor} value={c.valor} className="text-base">
                {c.rotulo}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="quem-aprovou" className="text-base">
          Quem confirmou e o que disse
        </Label>
        <Input
          id="quem-aprovou"
          className="h-11 text-base"
          maxLength={300}
          value={valor.quem}
          placeholder="Ex.: a dona da loja disse que pode fazer"
          onChange={(e) => aoMudar({ ...valor, quem: e.target.value })}
        />
      </div>
    </div>
  );
}
