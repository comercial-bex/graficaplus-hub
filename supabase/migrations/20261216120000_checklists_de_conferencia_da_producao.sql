-- Checklists de conferência da produção (16/12/2026).
--
-- A tela "Qualidade" da OS (`QualidadeDaOS`) e o `fechar_os` leem UMA tabela:
-- `qualidade_checklists` (itens em jsonb). A família normalizada
-- (`checklist_modelos` → `checklist_itens_modelo` → `checklists_os` →
-- `checklist_respostas`) está vazia e nenhuma tela a lê (a migração
-- 20260825120000 já dizia isso), então os checklists novos entram AQUI, onde a
-- tela os usa de verdade.
--
-- O que entra são conferências do que FICOU PRONTO (acabamento, montagem,
-- instalação, saída): a tela de inspeção termina num veredito da OS inteira, e
-- `veredito_qualidade_os` olha o mais recente. Uma lista de "antes de imprimir"
-- ali convidaria a clicar "Aprovado" antes de produzir e deixaria o
-- `fechar_os` passar sem conferência da peça pronta. Rotinas de preparo
-- (arquivo, máquina, material) pedem outro desenho e ficam de fora.
--
-- Textos escritos pela Bex, na linguagem da oficina. Cada item vale para QUALQUER
-- OS da lista: a tela só tem caixa marcada ou não marcada (não há "não se
-- aplica"), e um item que não se aplica apareceria como "não conforme" no
-- histórico.
--
-- `operacao` é a etapa da OS em que a lista é a sugerida (a tela compara com o
-- status da OS). `nome` é o que o seletor mostra.
--
-- Aditiva: uma coluna e cinco linhas novas; o checklist de adesivos que já está
-- em uso não muda de itens. Idempotente: roda duas vezes sem duplicar.

alter table public.qualidade_checklists
  add column if not exists nome text;

comment on column public.qualidade_checklists.nome is
  'Nome que o seletor da tela de inspeção mostra. Vazio: a tela monta o rótulo com categoria e operação.';

-- O checklist de adesivos já em uso ganha nome; itens e uso ficam como estão.
update public.qualidade_checklists
   set nome = 'Adesivos — conferência da impressão'
 where nome is null
   and categoria = 'adesivos'
   and operacao = 'impressao';

insert into public.qualidade_checklists (nome, categoria, operacao, itens, ativo)
select v.nome, v.categoria, v.operacao, v.itens::jsonb, true
from (values
  ('Corte e acabamento', 'acabamento', 'em_acabamento',
   '["Medida final conferida com a trena contra a OS","Cortes retos e no esquadro, sem rebarba nem fio branco","Bordas e cantos limpos, sem descolar","Acabamentos pedidos (ilhós, bainha, solda, laminação) completos e firmes","Superfície sem bolha, poeira nem marca de rolo","Cor e acabamento iguais ao pedido","Peças contadas e identificadas com o número da OS"]'),
  ('Recorte e depilação de vinil', 'adesivos', 'em_acabamento',
   '["Contorno do recorte acompanha a arte aprovada","Letras e detalhes pequenos inteiros, nenhum perdido na depilação","Cor e acabamento do vinil iguais ao pedido","Sem corte incompleto nem fiapo de vinil preso","Transfer aplicado sem bolha nem dobra","Peça identificada com o lado e a posição de aplicação","Quantidade de peças bate com a OS"]'),
  ('Montagem de placa e fachada', 'comunicacao_visual', 'em_acabamento',
   '["Chapas cortadas na medida e no esquadro","Adesivo aplicado alinhado e sem bolha","Estrutura montada, firme e sem folga","Furos e pontos de fixação marcados","Película protetora mantida até a instalação","Peças numeradas na ordem de montagem","Parafusos, buchas e ferragens separados e contados","Peça pronta fotografada antes de carregar"]'),
  ('Instalação no local', 'instalacao', 'em_instalacao',
   '["OS e arte aprovada em mãos","Ferramentas e material de fixação conferidos antes de sair","Área isolada para quem passa por perto","Trabalho acima de 2 m: análise de risco feita e só sobe quem tem treinamento de trabalho em altura (NR-35)","Equipamento de acesso (escada, andaime, plataforma) em bom estado","Peça na posição combinada, nivelada e alinhada","Fixação firme, sem balançar","Local limpo, sem sobra de material","Serviço pronto fotografado e cliente de acordo"]'),
  ('Conferência antes da entrega', null, 'aguardando_retirada',
   '["Produto igual à arte aprovada pelo cliente","Medidas e quantidades batem com a OS","Cores conferidas contra a prova aprovada","Acabamentos pedidos completos e firmes","Sem mancha, risco, bolha nem dobra","Embalado e identificado com o nome do cliente e o número da OS","Saldo cobrado ou combinado com o cliente"]')
) as v(nome, categoria, operacao, itens)
where not exists (
  select 1 from public.qualidade_checklists q where q.nome = v.nome
);

-- DESFAZER (não faz parte da migração; só para a equipe):
--   Lista que já tem inspeção NÃO pode ser apagada (qualidade_inspecoes.checklist_id
--   aponta para ela): desative com `update ... set ativo = false`.
--   delete from public.qualidade_checklists
--    where nome in ('Corte e acabamento','Recorte e depilação de vinil',
--                   'Montagem de placa e fachada','Instalação no local',
--                   'Conferência antes da entrega')
--      and not exists (select 1 from public.qualidade_inspecoes i
--                       where i.checklist_id = qualidade_checklists.id);
--   update public.qualidade_checklists set nome = null
--    where nome = 'Adesivos — conferência da impressão';
--   alter table public.qualidade_checklists drop column if exists nome;
