import { useId } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { Input } from "@/components/ui/input";
import { buscarFornecedores, CHAVE_DOS_FORNECEDORES } from "@/components/fornecedores/dados";
import { fornecedorDoCadastro } from "@/domain/fornecedores/nome-do-fornecedor";

/**
 * Nome do fornecedor com os do cadastro como sugestão. Aceita nome de fora
 * (loja avulsa); a linha de baixo diz se vai ficar ligado ao cadastro, que é
 * o que permite somar quanto se deve a cada um. Quem liga é o banco, pelo nome.
 */
export function CampoDeFornecedor({
  id,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const lista = useId();
  const { hasPermission } = useAuth();
  // As mesmas chaves que deixam ler `fornecedores` no banco.
  const podeLer =
    hasPermission("financeiro.read") ||
    hasPermission("compras.read") ||
    hasPermission("catalogo.read");
  const { data, isSuccess } = useQuery({
    queryKey: CHAVE_DOS_FORNECEDORES,
    queryFn: buscarFornecedores,
    enabled: podeLer,
  });
  const fornecedores = data ?? [];
  const achado = fornecedorDoCadastro(value, fornecedores);
  return (
    <>
      <Input
        id={id}
        list={lista}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-11 md:h-9"
      />
      <datalist id={lista}>
        {fornecedores
          .filter((f) => f.ativo)
          .map((f) => (
            <option key={f.id} value={f.nome} />
          ))}
      </datalist>
      {isSuccess && value.trim() !== "" && value.trim().toLowerCase() !== "a definir" && (
        <p className="text-xs text-muted-foreground">
          {achado
            ? `Ligado ao cadastro: ${achado.nome}.`
            : "Fora do cadastro: fica só o nome. Cadastre em Fornecedores para somar o que se deve a ele."}
        </p>
      )}
    </>
  );
}
