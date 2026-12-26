import { createFileRoute } from "@tanstack/react-router";
import { mensagemErro } from "@/lib/erros";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import {
  KeyRound,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge, badgeVariants } from "@/components/ui/badge";
import { ComissaoCell } from "@/components/usuarios/comissao-cell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SectionHeader } from "@/components/bex/SectionHeader";
import { StatusChip } from "@/components/bex/StatusChip";
import { KpiCard } from "@/components/bex/KpiCard";
import { NeonButton } from "@/components/bex/NeonButton";
import { useAuth, type AppRole } from "@/lib/auth-context";
import { Dica, DicaIcone } from "@/components/bex/Dica";
import { dicaAcao, dicaCampo, dicaTela } from "@/lib/dicas";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ParceirosAcesso } from "@/components/usuarios/parceiros-acesso";
import { NovoUsuarioEmPassos } from "@/components/usuarios/novo-usuario-em-passos";
import { PermissoesDaPessoaSheet } from "@/components/usuarios/permissoes-da-pessoa";
import {
  atribuirPerfil,
  atualizarUsuario,
  criarUsuario,
  definirAtivo,
  definirSenha,
  enviarResetSenha,
  excluirUsuario,
  listarUsuarios,
  removerPerfil,
  type UsuarioAdmin,
} from "@/lib/api/usuarios.functions";

export const Route = createFileRoute("/_authenticated/usuarios")({
  head: () => ({
    meta: [
      { title: "Equipe e acessos — BEX PRINT OS" },
      {
        name: "description",
        content:
          "Cadastre usuários, edite dados, defina perfis de acesso e gerencie senhas do BEX PRINT OS.",
      },
      { property: "og:title", content: "Equipe e acessos — BEX PRINT OS" },
      {
        property: "og:description",
        content: "Gestão completa de usuários e perfis de acesso do ERP BEX PRINT.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UsuariosPage,
});

const ROLES: AppRole[] = [
  "admin",
  "gestor",
  "financeiro",
  "vendedor",
  "designer",
  "operador",
  "estoque",
  "instalador",
  "cliente",
];

function gerarSenha() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  let out = "";
  const buf = new Uint32Array(10);
  crypto.getRandomValues(buf);
  for (const n of buf) out += chars[n % chars.length];
  return `${out}@7`;
}

type FormState = {
  id?: string;
  nome: string;
  email: string;
  telefone: string;
  cargo: string;
  ativo: boolean;
  senha: string;
  role: AppRole | "";
};

const emptyForm: FormState = {
  nome: "",
  email: "",
  telefone: "",
  cargo: "",
  ativo: true,
  senha: "",
  role: "",
};

function EquipePage() {
  const qc = useQueryClient();
  const { user, hasRole } = useAuth();
  // O painel de permissões é só do administrador: espelha o has_role(admin)
  // que as funções do banco conferem (e a lista desta tela já é só dele).
  const ehAdmin = hasRole("admin");
  const [permissoesDe, setPermissoesDe] = useState<{ id: string; nome: string } | null>(null);

  const listar = useServerFn(listarUsuarios);
  const criar = useServerFn(criarUsuario);
  const atualizar = useServerFn(atualizarUsuario);
  const setAtivo = useServerFn(definirAtivo);
  const setSenha = useServerFn(definirSenha);
  const resetSenha = useServerFn(enviarResetSenha);
  const excluir = useServerFn(excluirUsuario);
  const addRole = useServerFn(atribuirPerfil);
  const delRole = useServerFn(removerPerfil);

  const [busca, setBusca] = useState("");
  const [filtroPerfil, setFiltroPerfil] = useState<string>("todos");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");

  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [passosAberto, setPassosAberto] = useState(false);
  const [senhaAlvo, setSenhaAlvo] = useState<UsuarioAdmin | null>(null);
  const [novaSenha, setNovaSenha] = useState("");
  const [excluirAlvo, setExcluirAlvo] = useState<UsuarioAdmin | null>(null);
  const [novoRole, setNovoRole] = useState<Record<string, AppRole>>({});

  const {
    data: todos = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["usuarios-admin"],
    queryFn: () => listar({ data: undefined }),
  });
  // Parceiro/terceirizado não é equipe: tem aba própria. Se a consulta falhar,
  // a lista segue inteira (melhor mostrar de mais do que esconder alguém).
  const { data: idsDeParceiros } = useQuery({
    queryKey: ["parceiros-usuario-ids"],
    queryFn: async () => {
      const { data, error: erro } = await (supabase as any).from("parceiros").select("usuario_id").not("usuario_id", "is", null);
      if (erro) throw erro;
      return new Set<string>((data ?? []).map((r: { usuario_id: string }) => r.usuario_id));
    },
  });
  const users = useMemo(
    () => todos.filter((u) => !idsDeParceiros?.has(u.id)),
    [todos, idsDeParceiros],
  );

  const invalidate = () => qc.invalidateQueries({ queryKey: ["usuarios-admin"] });

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      toast.success(ok);
      invalidate();
      return true;
    } catch (e) {
      toast.error(mensagemErro(e));
      return false;
    }
  };

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return users.filter((u) => {
      if (termo && !`${u.nome} ${u.email}`.toLowerCase().includes(termo)) return false;
      if (filtroPerfil !== "todos" && !u.roles.includes(filtroPerfil)) return false;
      if (filtroStatus === "ativos" && !u.ativo) return false;
      if (filtroStatus === "inativos" && u.ativo) return false;
      return true;
    });
  }, [users, busca, filtroPerfil, filtroStatus]);

  const totais = useMemo(
    () => ({
      total: users.length,
      ativos: users.filter((u) => u.ativo).length,
      admins: users.filter((u) => u.roles.includes("admin")).length,
      semPerfil: users.filter((u) => u.roles.length === 0).length,
    }),
    [users],
  );

  async function salvarForm() {
    if (!form) return;
    if (!form.nome.trim() || !form.email.trim()) {
      toast.error("Nome e e-mail são obrigatórios");
      return;
    }
    setSaving(true);
    const isEdit = Boolean(form.id);
    if (!isEdit && form.senha.length < 8) {
      toast.error("A senha inicial precisa de ao menos 8 caracteres");
      setSaving(false);
      return;
    }
    const ok = await run(
      () =>
        isEdit
          ? atualizar({
              data: {
                id: form.id!,
                nome: form.nome.trim(),
                email: form.email.trim(),
                telefone: form.telefone.trim() || null,
                cargo: form.cargo.trim() || null,
                ativo: form.ativo,
              },
            })
          : criar({
              data: {
                nome: form.nome.trim(),
                email: form.email.trim(),
                senha: form.senha,
                telefone: form.telefone.trim() || null,
                cargo: form.cargo.trim() || null,
                ativo: form.ativo,
                ...(form.role ? { role: form.role } : {}),
              },
            }),
      isEdit ? "Usuário atualizado" : "Usuário criado",
    );
    setSaving(false);
    if (ok) setForm(null);
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        ajuda={dicaTela("/usuarios")}
        breadcrumb="Administração"
        title="Equipe e acessos"
        description="Cadastre a equipe, defina perfis de acesso, altere senhas e controle quem pode entrar no sistema. Em Permissões, veja o que cada pessoa pode fazer e dê ou tire uma permissão só dela."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => setForm({ ...emptyForm, senha: gerarSenha() })}
            >
              Cadastro completo
            </Button>
            <NeonButton onClick={() => setPassosAberto(true)}>
              <Plus className="h-4 w-4" /> Novo usuário
            </NeonButton>
          </>
        }
      />

      <NovoUsuarioEmPassos
        aberto={passosAberto}
        onFechar={() => setPassosAberto(false)}
        onAbrirCadastroCompleto={() => setForm({ ...emptyForm, senha: gerarSenha() })}
      />

      {/* Lista que não carregou não tem zero pessoas: "—", e o erro aparece na tabela. */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Usuários" value={error ? "—" : totais.total} icon={Users} />
        <KpiCard label="Ativos" value={error ? "—" : totais.ativos} icon={UserCheck} tone="lime" />
        <KpiCard label="Administradores" value={error ? "—" : totais.admins} icon={Shield} tone="magenta" />
        <KpiCard label="Sem perfil" value={error ? "—" : totais.semPerfil} tone="muted" />
      </div>

      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Buscar por nome ou e-mail"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por nome ou e-mail"
                className="pl-9"
              />
            </div>
            <Select value={filtroPerfil} onValueChange={setFiltroPerfil}>
              <SelectTrigger aria-label="Perfil" className="w-44">
                <SelectValue placeholder="Perfil" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os perfis</SelectItem>
                {ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filtroStatus} onValueChange={setFiltroStatus}>
              <SelectTrigger aria-label="Status" className="w-36">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="ativos">Ativos</SelectItem>
                <SelectItem value="inativos">Inativos</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Contato</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>Comissão</TableHead>
                  <TableHead>Perfis</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                      Carregando usuários...
                    </TableCell>
                  </TableRow>
                )}
                {!isLoading && error && (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-destructive">
                      {error instanceof Error ? error.message : "Falha ao carregar usuários"}
                    </TableCell>
                  </TableRow>
                )}
                {!isLoading && !error && filtrados.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                      Nenhum usuário encontrado com esses filtros.
                    </TableCell>
                  </TableRow>
                )}
                {filtrados.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          {u.avatar_url && <AvatarImage src={u.avatar_url} alt={u.nome} />}
                          <AvatarFallback className="text-xs font-bold">
                            {u.nome.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="truncate font-medium">{u.nome}</div>
                          <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                            {u.ultimo_acesso
                              ? `Último acesso ${new Date(u.ultimo_acesso).toLocaleDateString("pt-BR")}`
                              : "Nunca acessou"}
                          </div>
                          {ehAdmin && (
                            <Dica texto={dicaAcao("/usuarios", "permissoes")}>
                              <Button
                                variant="link"
                                size="sm"
                                className="h-8 gap-1 px-0 text-xs"
                                onClick={() => setPermissoesDe({ id: u.id, nome: u.nome })}
                              >
                                <ShieldCheck className="h-3.5 w-3.5" /> Permissões
                              </Button>
                            </Dica>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{u.email}</div>
                      <div className="text-xs text-muted-foreground">{u.telefone ?? "—"}</div>
                    </TableCell>
                    <TableCell className="text-sm">{u.cargo_pretendido ?? "—"}</TableCell>
                    <TableCell><ComissaoCell usuarioId={u.id} /></TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1">
                        {u.roles.length === 0 && (
                          <span className="text-xs text-muted-foreground">Sem perfil</span>
                        )}
                        {u.roles.map((r) => (
                          // Era um selo clicável: remover o perfil só se descobria pelo title, e
                          // sem teclado. Agora é botão, com o nome da ação para o leitor de tela.
                          <button
                            key={r}
                            type="button"
                            aria-label={`Remover o perfil ${r}`}
                            className={`${badgeVariants({ variant: "secondary" })} cursor-pointer`}
                            onClick={() =>
                              run(
                                () => delRole({ data: { id: u.id, role: r as AppRole } }),
                                "Perfil removido",
                              )
                            }
                          >
                            {r} ×
                          </button>
                        ))}
                        <div className="flex items-center gap-1">
                          <Select
                            value={novoRole[u.id] ?? ""}
                            onValueChange={(v: AppRole) => setNovoRole({ ...novoRole, [u.id]: v })}
                          >
                            <SelectTrigger aria-label="+ perfil" className="h-7 w-28 text-xs">
                              <SelectValue placeholder="+ perfil" />
                            </SelectTrigger>
                            <SelectContent>
                              {ROLES.filter((r) => !u.roles.includes(r)).map((r) => (
                                <SelectItem key={r} value={r}>
                                  {r}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2"
                            disabled={!novoRole[u.id]}
                            onClick={() =>
                              run(
                                () => addRole({ data: { id: u.id, role: novoRole[u.id]! } }),
                                "Perfil atribuído",
                              )
                            }
                          >
                            +
                          </Button>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          aria-label={`${u.nome ?? u.email ?? "Usuário"} ativo`}
                          checked={u.ativo}
                          disabled={u.id === user?.id}
                          onCheckedChange={(v) =>
                            run(
                              () => setAtivo({ data: { id: u.id, ativo: v } }),
                              v ? "Usuário ativado" : "Usuário inativado",
                            )
                          }
                        />
                        <StatusChip
                          label={u.ativo ? "Ativo" : "Inativo"}
                          tone={u.ativo ? "lime" : "muted"}
                        />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label="Ações do usuário">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() =>
                              setForm({
                                id: u.id,
                                nome: u.nome,
                                email: u.email,
                                telefone: u.telefone ?? "",
                                cargo: u.cargo_pretendido ?? "",
                                ativo: u.ativo,
                                senha: "",
                                role: "",
                              })
                            }
                          >
                            <Pencil className="mr-2 h-4 w-4" /> Editar dados
                          </DropdownMenuItem>
                          {ehAdmin && (
                            <DropdownMenuItem onClick={() => setPermissoesDe({ id: u.id, nome: u.nome })}>
                              <ShieldCheck className="mr-2 h-4 w-4" /> Permissões
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => {
                              setSenhaAlvo(u);
                              setNovaSenha(gerarSenha());
                            }}
                          >
                            <KeyRound className="mr-2 h-4 w-4" /> Alterar senha
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              run(
                                () =>
                                  resetSenha({
                                    data: {
                                      email: u.email,
                                      redirectTo: `${window.location.origin}/reset-password`,
                                    },
                                  }),
                                "Link de redefinição enviado",
                              )
                            }
                          >
                            <Mail className="mr-2 h-4 w-4" /> Enviar link de redefinição
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            disabled={u.id === user?.id}
                            onClick={() => setExcluirAlvo(u)}
                          >
                            <Trash2 className="mr-2 h-4 w-4" /> Excluir usuário
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <PermissoesDaPessoaSheet pessoa={permissoesDe} onFechar={() => setPermissoesDe(null)} />

      {/* Criar / editar */}
      <Dialog open={Boolean(form)} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{form?.id ? "Editar usuário" : "Novo usuário"}</DialogTitle>
            <DialogDescription>
              {form?.id
                ? "Atualize os dados cadastrais e o status de acesso."
                : "Cria o acesso e o cadastro do usuário de uma só vez."}
            </DialogDescription>
          </DialogHeader>
          {form && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="usuario-6-nome-completo" className="flex items-center gap-1.5">Nome completo<DicaIcone texto={dicaCampo("/usuarios", "Nome completo")} rotulo="Nome completo" /></Label>
                <Input id="usuario-6-nome-completo"
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder="Ex.: Maria Souza"
                />
              </div>
              <div>
                <Label htmlFor="usuario-5-e-mail" className="flex items-center gap-1.5">E-mail<DicaIcone texto={dicaCampo("/usuarios", "E-mail")} rotulo="E-mail" /></Label>
                <Input id="usuario-5-e-mail"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="nome@empresa.com"
                />
              </div>
              <div>
                <Label htmlFor="usuario-4-telefone" className="flex items-center gap-1.5">Telefone<DicaIcone texto={dicaCampo("/usuarios", "Telefone")} rotulo="Telefone" /></Label>
                <Input id="usuario-4-telefone"
                  value={form.telefone}
                  onChange={(e) => setForm({ ...form, telefone: e.target.value })}
                  placeholder="(00) 00000-0000"
                />
              </div>
              <div>
                <Label htmlFor="usuario-3-cargo" className="flex items-center gap-1.5">Cargo<DicaIcone texto={dicaCampo("/usuarios", "Cargo")} rotulo="Cargo" /></Label>
                <Input id="usuario-3-cargo"
                  value={form.cargo}
                  onChange={(e) => setForm({ ...form, cargo: e.target.value })}
                  placeholder="Ex.: Designer"
                />
              </div>
              {!form.id && (
                <div>
                  <Label htmlFor="usuario-2-perfil-inicial" className="flex items-center gap-1.5">Perfil inicial<DicaIcone texto={dicaCampo("/usuarios", "Perfil inicial")} rotulo="Perfil inicial" /></Label>
                  <Select
                    value={form.role}
                    onValueChange={(v: AppRole) => setForm({ ...form, role: v })}
                  >
                    <SelectTrigger id="usuario-2-perfil-inicial">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {!form.id && (
                <div className="sm:col-span-2">
                  <Label htmlFor="usuario-1-senha-inicial" className="flex items-center gap-1.5">Senha inicial<DicaIcone texto={dicaCampo("/usuarios", "Senha inicial")} rotulo="Senha inicial" /></Label>
                  <div className="flex gap-2">
                    <Input id="usuario-1-senha-inicial"
                      value={form.senha}
                      onChange={(e) => setForm({ ...form, senha: e.target.value })}
                      placeholder="Mínimo 8 caracteres"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setForm({ ...form, senha: gerarSenha() })}
                    >
                      Gerar
                    </Button>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3 sm:col-span-2">
                <Switch
                  checked={form.ativo}
                  disabled={!!form.id && form.id === user?.id}
                  onCheckedChange={(v) => setForm({ ...form, ativo: v })}
                />
                <span className="text-sm text-muted-foreground">
                  Usuário ativo (pode acessar o sistema)
                </span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>
              Cancelar
            </Button>
            <Button onClick={salvarForm} disabled={saving}>
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Alterar senha */}
      <Dialog open={Boolean(senhaAlvo)} onOpenChange={(o) => !o && setSenhaAlvo(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Alterar senha</DialogTitle>
            <DialogDescription>
              Defina uma nova senha para {senhaAlvo?.nome}. Informe-a ao usuário por um canal
              seguro.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <Input value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} />
            <Button type="button" variant="outline" onClick={() => setNovaSenha(gerarSenha())}>
              Gerar
            </Button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSenhaAlvo(null)}>
              Cancelar
            </Button>
            <Button
              onClick={async () => {
                if (novaSenha.length < 8) return toast.error("Mínimo de 8 caracteres");
                const ok = await run(
                  () => setSenha({ data: { id: senhaAlvo!.id, senha: novaSenha } }),
                  "Senha atualizada",
                );
                if (ok) setSenhaAlvo(null);
              }}
            >
              Salvar senha
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Excluir */}
      <AlertDialog open={Boolean(excluirAlvo)} onOpenChange={(o) => !o && setExcluirAlvo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {excluirAlvo?.nome}?</AlertDialogTitle>
            <AlertDialogDescription>
              O acesso, os perfis e o cadastro serão removidos permanentemente. Esta ação não pode
              ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                const ok = await run(
                  () => excluir({ data: { id: excluirAlvo!.id } }),
                  "Usuário excluído",
                );
                if (ok) setExcluirAlvo(null);
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function UsuariosPage() {
  const { hasPermission, hasRole } = useAuth();
  return (
    <Tabs defaultValue="equipe" className="space-y-4">
      <TabsList>
        <TabsTrigger value="equipe">Equipe</TabsTrigger>
        <TabsTrigger value="parceiros">Parceiros e terceirizados</TabsTrigger>
      </TabsList>
      <TabsContent value="equipe">
        <EquipePage />
      </TabsContent>
      <TabsContent value="parceiros">
        <ParceirosAcesso podeEditar={hasRole("admin") || hasPermission("parceiros.manage")} />
      </TabsContent>
    </Tabs>
  );
}
