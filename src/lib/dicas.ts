/**
 * Textos de ajuda do sistema, em um lugar só.
 *
 * Cada tela tem: `menu` (frase curta que aparece ao passar o mouse no menu
 * lateral), `tela` (explicação ao lado do título), `campos` (dicas de
 * formulário) e `acoes` (o que cada botão faz — e por que às vezes está
 * bloqueado). Mantendo tudo aqui, mudar uma frase muda em todo o sistema.
 */

export type DicasTela = {
  menu: string;
  tela: string;
  campos?: Record<string, string>;
  acoes?: Record<string, string>;
};

export const dicas = {
  "/parceiros": {
    menu: "Rede de parceiros: níveis, metas, ofertas e quem está esfriando.",
    tela: "Quem compra da gráfica para vender com a própria marca. Aqui você cadastra o parceiro, dá o acesso ao painel dele, define níveis de desconto, metas com prêmio e ofertas que aparecem para ele. Os orçamentos que o parceiro faz para os clientes dele são dele: a gráfica vê quanto ele trabalha (orçamentos, m², pedidos), nunca quem são os clientes.",
    campos: {
      compras_30_dias:
        "Quanto o parceiro comprou da gráfica nos últimos 30 dias (OS não canceladas do cliente dele). Só aparece para quem vê financeiro.",
      orcamentos_30_dias:
        "Quantos orçamentos ele fez no painel dele no último mês. Mostra se ele está trabalhando mesmo quando ainda não fechou pedido.",
      m2_orcados_30_dias: "Metragem somada dos orçamentos dele no mês. É o tamanho do trabalho na mão dele.",
      pedidos_30_dias: "Quantos orçamentos dele viraram pedido para a gráfica no mês.",
      credito: "Saldo de cashback, prêmios de meta e ajustes. Ele abate isso no próximo pedido, como desconto.",
      ultimo_acesso: "Última vez que ele abriu o painel. Quem nunca entrou normalmente não recebeu o acesso direito.",
      nivel:
        "Calculado sozinho pelo valor comprado nos últimos 90 dias. 'Garantido' quer dizer que a gestão fixou um nível mínimo para ele.",
      compras_em_90_dias:
        "Quanto o parceiro precisa comprar em 90 dias para entrar neste nível. Divida por 3 para pensar por mês.",
      desconto_na_tabela:
        "Quanto ele paga a menos que o preço de balcão. É o ganho dele ao vender pelo mesmo preço que a gráfica cobra.",
      desconto_em_preco_por_faixa:
        "Desconto extra nos produtos de campanha, que já têm preço por quantidade e não têm custo cadastrado — por isso é separado e menor.",
      volta_em_credito: "Cashback: percentual do pedido que volta como crédito quando a OS é paga.",
      beneficios: "Frases que o parceiro vê no painel dele. Prometa só o que a gráfica cumpre.",
      o_que_conta: "A conta da meta: valor comprado, metragem comprada ou quantidade de pedidos no período.",
      meta: "O número que ele precisa alcançar no período para ganhar o prêmio.",
      premio:
        "Crédito entra sozinho no saldo dele assim que bate. Produto e brinde ficam na aba Recompensas para a equipe entregar.",
      para_quem: "Dá para restringir a meta ou a oferta a um nível para cima (ex.: só Ouro e Diamante).",
      preco_da_oferta:
        "Preço promocional por unidade de venda. Só vale enquanto for menor que o preço de parceiro dele, e só no prazo.",
      abrir_como_aviso: "A oferta aparece sozinha quando o parceiro entra no painel, uma única vez.",
      motivo: "O parceiro vê este texto no extrato dele. Escreva para ele entender sem precisar perguntar.",
    },
    acoes: {
      novo_parceiro:
        "Transforma um cliente já cadastrado em parceiro. É pelo cadastro de cliente que as compras dele contam para nível e meta.",
      dar_acesso:
        "Cria o login do painel (ou liga uma conta que ele já criou) e gera a mensagem pronta para mandar no WhatsApp.",
      ajustar_credito: "Dá ou tira crédito manualmente. Sempre com motivo, porque o parceiro lê esse texto.",
      entregar_recompensa: "Marca o prêmio de produto ou brinde como entregue. O parceiro vê isso no painel.",
      simular: "Mostra, com os produtos reais da gráfica, quanto sobra de margem em cada desconto antes de salvar.",
      extrato_do_contador:
        "Fecha o mês do clube: quanto de crédito foi dado, quanto foi usado, quanto ficou em aberto e quais prêmios saíram.",
    },
  },
  "/parceiro": {
    menu: "Painel do parceiro.",
    tela: "Seu painel: sua tabela de preços, seus orçamentos com a sua marca, seus pedidos e o seu crédito.",
    campos: {
      seu_nivel:
        "Sobe sozinho pelo quanto você comprou nos últimos 90 dias. Quanto mais alto, menor o preço que você paga.",
      desconto: "Quanto você paga a menos que o preço de balcão da gráfica.",
      seu_credito:
        "Dinheiro seu para abater no próximo pedido. Vem do cashback dos pedidos pagos, das metas batidas e de ajustes da gráfica.",
      metas: "Todo parceiro que bate a meta ganha o prêmio. Não é sorteio: não depende de sorte nem de ser o primeiro.",
      balcao: "O preço que a gráfica cobra do cliente final. Se você vender por ele, o seu ganho é o desconto do seu nível.",
      peca_minima: "Peças menores que essa área são cobradas como se tivessem o tamanho mínimo — o corte e o setup existem do mesmo jeito.",
      faixa: "Quanto maior a quantidade no mesmo pedido, menor o preço por unidade.",
      item_livre: "Serviço seu (instalação, arte, deslocamento). Entra no PDF do seu cliente e não vira pedido na gráfica.",
      seu_preco: "O preço que VOCÊ cobra do seu cliente. A gráfica não vê este valor.",
      voce_paga: "O que a gráfica vai te cobrar por este item quando virar pedido.",
      seu_ganho: "A diferença entre o que o seu cliente paga e o que você paga à gráfica.",
      validade: "Quantos dias o preço vale para o seu cliente. Sai impresso no PDF.",
      cobrar_por: "Unidade: por metro quadrado (usa largura × altura) ou por unidade.",
      comprar_da_grafica:
        "Compra direta: você mesmo compra da gráfica, com o preço do seu nível, sem cliente e sem PDF. Vira ordem de produção.",
      comprado_no_mes: "Soma das suas compras diretas desde o dia 1º deste mês.",
      saldo_a_pagar: "Estimativa: metade do valor das compras feitas com sinal de 50%. Confirme com a gráfica o que já foi quitado.",
      orcar_com_marca: "Orçamento para o SEU cliente, com a sua logo no PDF. O cliente é seu: a gráfica não vê quem é.",
      orcamentos_no_mes: "Quantos orçamentos você criou neste mês.",
      em_aberto: "Orçamentos em rascunho, enviados ou aprovados pelo cliente que ainda não viraram pedido.",
      viraram_pedido: "Orçamentos que você mandou para a gráfica produzir.",
      pagamento:
        "Sinal (50%): paga metade agora e o resto na entrega. À vista: paga tudo agora. A produção começa depois do pagamento confirmado.",
      observacao_compra: "Recado para a gráfica: prazo, acabamento, entrega. Não é visto por ninguém de fora.",
      situacoes:
        "Rascunho: só você vê. Enviado: foi para o cliente. Cliente aprovou: falta virar pedido. Pedido feito: a gráfica recebeu. Perdido: o cliente não fechou.",
      tabela: "Preços que você paga à gráfica, já com o desconto do seu nível. Mais quantidade no mesmo pedido, menor o preço por unidade.",
      minha_marca: "Logo, nome, telefone e cor que saem no PDF dos seus orçamentos. A marca da gráfica não aparece.",
      convite: "Indique outro parceiro pelo seu link. Quando ele comprar, você ganha crédito.",
      pedidos: "O que você mandou produzir e em que etapa está na gráfica.",
    },
    acoes: {
      novo_orcamento: "Monta um orçamento com a sua marca para o seu cliente.",
      baixar_pdf: "Gera o PDF com o seu logo e os seus dados. Nada da gráfica aparece nele.",
      fazer_pedido: "Manda os itens de tabela para a gráfica produzir. Os preços são conferidos pela gráfica no envio.",
      duplicar: "Cria uma cópia deste orçamento para repetir o trabalho sem digitar tudo de novo.",
    },
  },
  "/contas-bancarias": {
    menu: "Saldo real das contas e importação do extrato do banco.",
    tela: "Cadastre as contas da gráfica e envie o extrato (OFX do banco ou planilha CSV). Cada lançamento novo entra no caixa e atualiza o saldo real; lançamentos já importados são ignorados, então pode reenviar o mesmo arquivo sem duplicar nada. Se o mesmo dinheiro já tinha sido lançado no sistema, use Conciliar na linha do extrato: ele passa a contar uma vez só.",
  },
  "/avisos": {
    menu: "Fila de mensagens automáticas e manuais que serão enviadas aos clientes.",
    tela: "Acompanhe os avisos gerados pelo sistema, veja o motivo de cada envio e corrija os que falharam. Um aviso só sai quando há cliente, telefone válido e conexão disponível.",
  },
  "/funil": {
    menu: "Negociações por etapa, do primeiro contato até a conversão em OS.",
    tela: "Visão comercial dos orçamentos por etapa. A etapa de cada lead vem da cadeia real (orçamento, OS, entrega), por isso os cartões não se arrastam; a produção só começa depois da aprovação e da conversão em ordem de serviço.",
    campos: {
      abas_por_canal:
        "Cada aba mostra os leads de um canal. WhatsApp entra sozinho; Instagram e Facebook só aparecem quando alguém cadastra o lead em Leads com essa origem. Indicação, Google, Balcão e as demais ficam em Outros.",
      total_da_aba:
        "Soma do valor de todos os cartões da aba: o valor orçado quando o lead tem orçamento, senão o valor potencial digitado no lead.",
      em_aberto: "Mesma soma, sem os leads entregues e os perdidos: o que ainda dá para trabalhar.",
      parceiros: "Parceiro é o terceirizado identificado no cadastro do lead. O filtro mostra somente parceiros, mantendo o canal selecionado. A marca não altera a etapa, a origem nem os valores.",
    },
  },
  "/breakdown-3d": {
    menu: "Composição do custo de cada peça 3D: material, máquina, energia e trabalho.",
    tela: "Abra o preço de uma peça 3D para conferir de onde cada valor veio. Os cálculos usam filamento, tempo de impressão, energia, mão de obra, perda e margem cadastrados no sistema.",
  },
  "/produtividade-3d": {
    menu: "Rendimento das impressoras 3D, falhas, horas usadas e peças concluídas.",
    tela: "Compare o tempo previsto com o realizado, a taxa de falhas e a ocupação das impressoras. Os números vêm dos apontamentos feitos na fila de produção 3D.",
  },
  "/telas": {
    menu: "Configure e acompanhe as TVs que exibem a fila da oficina.",
    tela: "Gerencie as telas da oficina, gere o código de pareamento e confira a última comunicação. Uma TV sem atualização pode estar sem internet, despareada ou com o navegador fechado.",
  },
  "/planilha-custos": {
    menu: "Custos reais usados para formar preços, margens e previsões.",
    tela: "Edite os custos-base da gráfica em um só lugar. Alterações afetam os próximos cálculos de orçamento e simulação; trabalhos já fechados preservam os valores registrados neles.",
  },
  "/reembolsos": {
    menu: "Compras da equipe com o próprio dinheiro: aprovar, pagar na sexta e ver o que cada produto gasta por fora.",
    tela: "Cada pedido vem com a foto do cupom e a OS para a qual foi a compra. O semáforo mostra a margem da OS antes e depois: verde o financeiro aprova; amarelo (abaixo de 20% ou OS sem custo) e vermelho (prejuízo) a gerência decide. O aprovado vira custo real da OS e entra na conta a pagar da sexta de cada pessoa; pagar a conta em Caixa e contas a pagar marca os reembolsos como pagos.",
  },
  "/meus-reembolsos": {
    menu: "Comprou algo para a gráfica com o seu dinheiro? Peça o reembolso com a foto do cupom.",
    tela: "Diga o que comprou, para qual OS (ou se foi despesa da empresa) e mande a foto do cupom ou da nota — sem foto não há reembolso. O aprovado é pago na sexta. Enquanto ninguém decidiu, você pode cancelar o pedido.",
  },
  "/fornecedores": {
    menu: "De quem a gráfica compra e o que foi comprado em cada um.",
    tela: "Cada fornecedor com o que se compra lá e os documentos que ele emitiu — venda, reserva paga sem nota e devolução —, com quem pagou (Agência Bex ou Bex Print) e o preço pago por m² ou ml contra o custo do cadastro. \"Registrar compra\" copia um documento novo, item por item; um registro errado sai com motivo. A compra lança a conta a pagar, em aberto; não mexe em estoque nem no custo. Quem vê o financeiro enxerga quanto falta pagar a cada fornecedor.",
  },
  "/compromissos": {
    menu: "Contas e obrigações futuras que entram na previsão do caixa.",
    tela: "Registre pagamentos previstos, recorrências e vencimentos. Eles entram no saldo projetado; o saldo real só muda quando o pagamento é efetivamente lançado.",
  },
  "/dashboard": {
    menu: "Visão geral do dia: vendas, produção e o que precisa de atenção.",
    tela: "Resumo do negócio em números reais do sistema. Os cartões mudam conforme os orçamentos, as ordens de serviço e os pagamentos registrados.",
    campos: {
      meta_vendido:
        "Soma das OS do mês em que você é quem trouxe a venda, já aprovadas e sem as canceladas. É a parte clara da barra. Ainda não vale para o nível: só o que for pago.",
      meta_pago:
        "Parte das OS do mês que o cliente já pagou. É a parte cheia da barra e é ela que define seu nível: 100% da meta é Ouro, 150% é Diamante.",
      meta_ritmo:
        "Quanto vender por dia útil (segunda a sexta) até o fim do mês para chegar ao próximo nível, contando só o que já foi pago.",
      meta_comissao:
        "O que você ganha hoje no nível em que está, sobre as OS pagas do mês. O percentual do nível vale para todas elas, não só para as que passam da meta. É pago no fechamento do mês pelo financeiro.",
    },
  },
  "/kanban": {
    menu: "Arraste as ordens de serviço entre as etapas da produção.",
    tela: "Quadro da produção. Arraste o cartão para mudar a etapa da ordem de serviço — cada mudança fica registrada no histórico. Cartões em vermelho estão com o prazo estourado.",
    acoes: {
      filtros:
        "Mostra só as ordens que interessam agora: por cliente, responsável, etapa ou prazo.",
    },
  },
  "/os": {
    menu: "Lista de todas as ordens de serviço, com etapa e prazo.",
    tela: "Todas as ordens de serviço da gráfica. Clique em uma linha para abrir o detalhe, apontar produção, baixar material e fechar o trabalho. A busca também avisa quando o pedido ainda é orçamento.",
    campos: {
      "quem trouxe a venda":
        "A pessoa da equipe que trouxe este trabalho — qualquer papel, não só vendedor. Se ela tiver comissão configurada, ganha um % do bruto quando a OS for paga. Só gestão e atendimento podem mudar.",
    },
    acoes: {
      nova: "Cria uma ordem de serviço do zero, sem passar por orçamento.",
    },
  },
  "/clientes": {
    menu: "Cadastro de clientes, contatos e histórico de compras.",
    tela: "Base de clientes. Um cliente cadastrado é o que permite converter orçamento em ordem de serviço, emitir documentos e acompanhar o histórico de compras.",
    campos: {
      tipo: "Pessoa física usa CPF; pessoa jurídica usa CNPJ e razão social.",
      documento:
        "CPF ou CNPJ. Com o CNPJ, o sistema tenta preencher endereço e razão social sozinho.",
      whatsapp: "Número usado para enviar orçamento, arte e aviso de entrega. Com DDD.",
      logo: "Logotipo do cliente. Aparece no cadastro e ajuda a identificar a arte na produção.",
      vendedor: "Quem responde por esse cliente. Usado nas metas e nos relatórios de vendas.",
    },
    acoes: {
      novo: "Abre o cadastro de um novo cliente.",
      excluir:
        "Remove o cliente. Não é possível quando já existem orçamentos ou ordens de serviço ligados a ele.",
    },
  },
  "/leads": {
    menu: "Contatos interessados que ainda não viraram cliente.",
    tela: "Funil de primeiros contatos. Registre a origem, acompanhe a conversa e converta em cliente quando o negócio avançar.",
    acoes: {
      converter:
        "Transforma o contato em cliente cadastrado, aproveitando nome, telefone e e-mail.",
    },
  },
  "/orcamentos": {
    menu: "Propostas para o cliente e conversão em ordem de serviço.",
    tela: "Todas as propostas comerciais. Monte os itens, envie ao cliente e, quando ele aprovar, converta em ordem de serviço com um clique.",
    campos: {
      cliente:
        "Cliente cadastrado. Sem cadastro dá para orçar, mas não dá para converter em ordem de serviço.",
      contato: "Nome de quem pediu o orçamento, para contatos que ainda não estão na base.",
      titulo: "Nome curto do trabalho, como o cliente reconhece: 'Fachada loja Centro'.",
      valor: "Valor total da proposta. Ao lançar itens, ele é recalculado automaticamente.",
      data_inicio: "Quando a produção começa, se o cliente aprovar.",
      prazo:
        "Data prometida de entrega. Alimenta o prazo da ordem de serviço e os alertas de atraso.",
      // Quadro Desconto (06/10/2026). A regra mora no banco — o gatilho de
      // totais de `orcamentos` recusa o que passa da alçada, venha da tela ou
      // não. Estes textos explicam a regra; quem decide é o banco.
      desconto:
        "Abate do total que o cliente paga. Sai no PDF em “Valor Desconto”, aparece como “Desconto” no link do cliente e vai para a OS: ela nasce com o total já descontado, e a conta a receber e as parcelas também.",
      modo_do_desconto:
        "Em %, o desconto acompanha o subtotal: se entrar ou sair item, o valor em reais muda junto. Em R$, o valor fica fixo e quem muda é o percentual.",
      alcada_do_desconto:
        "Quem vende decide sozinho até o mínimo da alçada: o custo da ficha dos itens mais a margem mínima de cada produto (30% quando o produto não tem margem mínima ou é item fora do catálogo), contando imposto e metade da taxa do cartão. O custo da ficha é o custo cheio, sem perdas, falha, extras da plotter nem ocupação. Por isso este mínimo fica abaixo do preço mínimo recomendado em Preços por produto. Se algum item não tem custo, vale o limite que a casa já usava: até 10% do subtotal.",
      alcada_sem_numero:
        "O limite em reais não aparece para você porque sai do custo das peças, que fica com o financeiro. O sistema confere enquanto você digita: se passar, o botão trava e diz por quê.",
      acima_da_alcada:
        "Passou do mínimo: só quem tem a permissão “Aprovar desconto” (hoje, gerente e administrador) aplica. O botão trava porque o banco recusaria de qualquer jeito — a regra vale para a tela, para o link e para a OS. Peça ao gerente para abrir este orçamento e aplicar; fica registrado quem aprovou.",
      piso_do_desconto:
        "Piso é onde o lucro zera pelo custo da ficha: material, máquina, mão de obra e rateio, mais imposto e cartão. Não conta perda, ocupação nem extras da plotter, então o lucro real zera um pouco acima. Abaixo dele, cada peça vendida sai do bolso da gráfica. Só quem aprova desconto aplica, e o sistema pede confirmação.",
      desconto_pendente:
        "A aprovação vale para o orçamento como estava. Os itens mudaram depois dela e, com os valores de agora, o desconto passa da alçada de quem vende: precisa de nova aprovação. Sem ela, o orçamento não vira OS.",
      mudou_depois_de_aprovado:
        "O orçamento mudou depois de aprovado. Peça nova aprovação ao cliente antes de virar OS.",
      desconto_sem_custo:
        "Item digitado à mão, sem custo cadastrado: o sistema não sabe onde fica o mínimo. Por isso vale o limite fixo de 10% do subtotal para quem vende; acima disso, é com quem aprova desconto.",
      desconto_so_material:
        "Estes produtos têm só o material no custo, sem hora de máquina e de gente. Com o custo menor que o real, o mínimo sai baixo e a alçada de quem vende fica maior do que devia. Complete a composição em Produtos.",
      // Escolha visual do produto no item (07/10/2026): tipo em cartões,
      // medidas desenhadas, resumo antes de adicionar.
      servico_detalhes_no_passo_4:
        "Serviço não tem acabamento. Especificações para a produção e artes ficam em 'Detalhes opcionais', no passo Preço e revisão.",
      tipo_de_produto:
        "O tipo é o primeiro filtro: mostra só os produtos daquela família e já diz o que o item precisa. Lona, adesivo e placa pedem largura × altura e vendem por m²; papel e brinde pedem só a quantidade. O tipo entra sozinho no campo 'Tipo de produto' (Lona, Adesivo, Placa…), que sai na coluna 'Tipo Produto' do PDF — dá para trocar o texto à mão.",
      medidas:
        "Largura (X) e altura (Y) da peça pronta. Escolha a unidade (mm, cm ou m) e digite como o cliente falou: 50 cm é 50 no campo de cm. O sistema converte para metros e mostra a conta; a área e o preço mudam enquanto você digita. A unidade escolhida fica lembrada neste aparelho. Os tamanhos prontos evitam redigitar medida — e medida redigitada é onde nasce erro de produção.",
      area_cobrada:
        "Área real é largura × altura vezes a quantidade. Área cobrada é a que entra no preço: igual à real, a não ser que a peça seja menor que a área mínima do produto — aí cada peça paga o mínimo.",
      area_minima:
        "Peça pequena consome o mesmo setup de máquina e o mesmo refile de uma grande. Por isso o produto pode ter uma área mínima: abaixo dela, cobra-se o mínimo por peça, vezes a quantidade. O valor vem do cadastro do produto; sem mínimo, cobra a área real.",
      quantidade:
        "Quantas peças iguais. Para cartão e panfleto a unidade é o milheiro: 2 = 2.000 folhas. Para bainha, metros; para instalação, horas.",
      acabamento:
        "O que a peça leva além da impressão: bainha, ilhós, refile, laminação, furos. Toque nos chips ou escreva. Sai no PDF e vai para a produção, mas não muda o preço sozinho — acabamento cobrado à parte entra como item.",
      especificacao:
        "Instruções para a oficina: material, cores, frente e verso, onde vai o ilhós. Sai no PDF embaixo da descrição e na via de produção.",
      item_fora_do_catalogo:
        "Item que não está no catálogo: você escreve a descrição, a unidade e o preço. Sem custo cadastrado, o desconto de quem vende fica limitado a 10% do subtotal.",
    },
    acoes: {
      aplicar_desconto:
        "Grava o desconto. O total, as parcelas, o PDF e o link do cliente mudam na hora.",
      aprovar_desconto:
        "Aprova o desconto com os valores de agora. Fica registrado com o seu nome; se o valor dos itens mudar de novo, ele volta a pedir aprovação.",
      tirar_desconto: "Volta o total para a soma dos itens. A aprovação, se havia, deixa de valer.",
      converter: "Cria a ordem de serviço a partir desta proposta. Exige um cliente cadastrado.",
      pdf: "Gera o orçamento impresso com dados da empresa, do cliente, medidas e valores.",
      producao: "Mesma impressão, sem valores — a via que vai para a oficina.",
      link: "Copia o endereço em que o cliente vê o orçamento e aprova pela internet.",
      whatsapp: "Abre a conversa no WhatsApp já com a mensagem e o link prontos.",
      artes:
        "Anexa as artes do item. A marcada com estrela é a que sai no PDF e no link do cliente.",
    },
  },
  "/catalogos": {
    menu: "A loja de brindes: foto, código BX, preço de venda, carrinho e orçamento.",
    tela: "O catálogo de brindes como uma loja, só para orçar: categorias (canetas, copos, chaveiros…), produtos com foto, código Bex Print (BX-0001…) e preço de venda, ficha com as opções de gravação, carrinho e 'Gerar orçamento' — um orçamento em rascunho com tudo, com ou sem cliente. É o que se mostra ao cliente no iPad, no computador ou no celular, por isso aqui não aparece custo nem margem: isso fica em Gerenciar, com a planilha, as fotos, a regra de venda e os links. Item sem regra de venda, fora da tabela ou com a unidade do preço em dúvida fica 'sob consulta': nunca R$ 0,00. Item sem foto não entra na loja.",
    campos: {
      margem:
        "Quanto o preço de venda fica acima do custo. 60% sobre R$ 10,00 de custo dá R$ 16,00. Sem margem, o item fica sob consulta.",
      frete:
        "Quanto custa trazer UMA peça do fornecedor até a gráfica. Entra antes da margem. No item vendido por cento, conta 100 vezes.",
      arredondamento:
        "O preço sempre arredonda PARA CIMA no passo escolhido: com R$ 0,50, R$ 33,33 vira R$ 33,50.",
    },
    acoes: {
      orcar:
        "Põe o item num orçamento em rascunho (ou num novo para o cliente), com o preço de venda e o custo gravados pelo sistema. Confere o mínimo e o múltiplo do fornecedor.",
      foto: "Escolhe a foto que mostra ESTE item, entre as fotos do mesmo código — ou tira a foto. Item sem foto não aparece no link do cliente.",
      duvida:
        "A tabela não diz se o valor é do pacote ou da peça. Registre o que o fornecedor confirmou: até lá o item fica sob consulta.",
      gerar_orcamento:
        "Cria UM orçamento em rascunho com todos os itens do carrinho que têm preço, pelo mesmo caminho de 'Adicionar ao orçamento'. Dá para deixar sem cliente (orçamento prévio) e vincular depois.",
      gerenciar:
        "A parte de dentro do catálogo: planilha do fornecedor, fotos, regra de venda (margem), links para clientes. Custo e margem só aparecem aqui.",
      pedidos:
        "Os pedidos de cotação que os clientes fizeram pelos links da vitrine: quem, quando e o quê. Responda pelo WhatsApp e marque como atendido.",
      cotacao:
        "O cliente monta o carrinho pelo link, diz nome e WhatsApp, e o pedido fica registrado aqui. Depois ele abre o WhatsApp com a lista pronta. Nada é mandado ao cliente automaticamente.",
    },
  },
  "/impressao-3d": {
    menu: "Orçamentos e trabalhos de impressão 3D.",
    tela: "Lista dos orçamentos de impressão 3D. O cálculo usa as tarifas reais de filamento, energia e mão de obra cadastradas no sistema.",
    acoes: {
      novo: "Abre a calculadora de orçamento 3D, com peso, tempo e acabamento.",
    },
  },
  "/orcamento-3d-novo": {
    menu: "Calculadora de orçamento de impressão 3D.",
    tela: "Monte o orçamento 3D peça por peça. Preencha peso, tempo e acabamento; o sistema aplica filamento, energia, mão de obra e margem para chegar ao preço. A embalagem é opcional: só entra quando você marca 'Cobrar embalagem neste item', e é cobrada uma vez por item 3D, qualquer que seja a quantidade.",
  },
  "/orcamento-trofeu-novo": {
    menu: "Calculadora de orçamento de troféu de acrílico.",
    tela: "Escolha o modelo, a altura, a quantidade e a arte. O preço vem do servidor e entra no orçamento como linha própria; a arte criada do zero entra como outra linha. Falta de estoque só avisa: dá para orçar sem a chapa e o gestor repõe antes de produzir. Quem vê custo ganha o simulador de multiplicador; abaixo do piso só o gestor dá o aval.",
  },
  "/orcamento-3d": {
    menu: "Detalhe do orçamento de impressão 3D.",
    tela: "Detalhe do orçamento 3D: peças, custos abertos e preço final. Aprovado, ele vira ordem de serviço com os trabalhos de impressão já criados.",
  },
  "/filamentos-3d": {
    menu: "Cadastro de filamentos, preços e rendimento.",
    tela: "Filamentos disponíveis com preço por quilo e perda estimada. É daqui que sai o custo de material dos orçamentos 3D.",
  },
  "/impressoras-3d": {
    menu: "Cadastro das impressoras 3D e seus custos por hora.",
    tela: "Impressoras 3D com consumo de energia, valor do equipamento e custo por hora. Esses números entram direto no preço de cada peça.",
  },
  "/configuracoes-3d": {
    menu: "Tarifas e margens usadas nos orçamentos 3D.",
    tela: "Parâmetros de precificação da impressão 3D: energia, mão de obra, perda e margem. Mudar aqui muda todos os próximos orçamentos.",
  },
  "/whatsapp": {
    menu: "Conversas com clientes pelo WhatsApp.",
    tela: "Caixa de entrada do WhatsApp da empresa. Responda o cliente (com respostas rápidas), ligue a conversa ao cliente e abra o orçamento já com o pedido. Para chamar um número que ainda não escreveu, use o botão Nova conversa e cole o número.",
    acoes: {
      nova_conversa:
        "Chamar um número que ainda não escreveu: cole o número (com ou sem +55, ou o link wa.me), dê um nome ao contato e a conversa abre pronta para escrever.",
    },
  },
  "/whatsapp-visao-geral": {
    menu: "Os números do atendimento: quem espera, quanto chegou, quem respondeu.",
    tela: "Como está o WhatsApp agora e nos últimos 7 dias: clientes esperando, mensagens recebidas e enviadas, tempo até a 1ª resposta, quem atendeu e quantos leads e orçamentos saíram da caixa. A faixa de cima diz se o número está conectado e recebendo.",
  },
  "/whatsapp-fila-humana": {
    menu: "Clientes esperando resposta, de quem espera há mais tempo.",
    tela: "As conversas abertas em que o cliente escreveu e ninguém respondeu ainda, inclusive as que a assistente passou para a equipe. Âmbar passa de 15 minutos; vermelho, de 1 hora. Assuma e responda pela caixa.",
  },
  "/whatsapp-monitor": {
    menu: "Acompanhamento das mensagens ligadas a cada trabalho.",
    tela: "Mostra as mensagens trocadas por ordem de serviço, para saber o que foi combinado com o cliente sem sair do sistema.",
    campos: {
      cobranca_modo:
        "Desligada: nada acontece. Ensaio: o sistema só anota o que teria mandado, sem mandar nada ao grupo. Ligada: a cobrança vai para o grupo da equipe no WhatsApp. Nunca vai nada ao cliente.",
      cobranca_min_pedido:
        "Minutos úteis depois que o cliente pediu orçamento sem receber nenhum. Passou disso, o grupo recebe a primeira cobrança, citando o responsável do atendimento.",
      cobranca_min_orcamento:
        "Minutos úteis depois que o orçamento foi criado e ainda não foi enviado ao cliente. Passou disso, o grupo recebe a primeira cobrança, citando o responsável e o vendedor do orçamento.",
      cobranca_min_gestor:
        "Minutos úteis depois da primeira cobrança sem solução. Passou disso, vai a segunda e última cobrança, que também chama a gerência.",
      cobranca_sabado:
        "Se o sábado de manhã conta como horário útil. Fora do horário útil o relógio para e nenhuma cobrança sai.",
    },
    acoes: {
      cobranca_salvar:
        "Grava o modo e os tempos da cobrança. Só administrador e gestor podem mudar. Ao passar para Ensaio ou Ligada, só contam os pedidos feitos dali em diante.",
    },
  },
  "/respostas-rapidas": {
    menu: "Mensagens prontas para agilizar o atendimento.",
    tela: "Textos padrão que a equipe usa no WhatsApp. Bom para orçamento enviado, arte aprovada e aviso de entrega.",
  },
  "/automacoes": {
    menu: "Avisos automáticos disparados por eventos do sistema.",
    tela: "Regras que avisam sozinhas: pagamento atrasado, estoque no mínimo, ordem de serviço concluída. Cada regra tem um gatilho e uma mensagem.",
  },
  "/design": {
    menu: "Artes em criação e aprovação do cliente.",
    tela: "Fila do design. Acompanhe o que está em criação, o que aguarda aprovação do cliente e o que voltou para ajuste.",
  },
  "/arquivos": {
    menu: "Todos os arquivos e artes enviados.",
    tela: "Arquivos do sistema: artes, briefings e comprovantes. Cada arquivo fica ligado ao cliente e ao trabalho de origem.",
  },
  "/maquinas": {
    menu: "Equipamentos da gráfica e custo por hora.",
    tela: "Parque de máquinas com velocidade e custo por hora. Esses valores entram no custo de produção de cada trabalho.",
    campos: {
      custo_hora:
        "Quanto a máquina custa por hora de uso, só pela locação ou pela depreciação. A energia entra à parte, pela potência da máquina vezes a tarifa. Na Plotter i1600, a manutenção, a limpeza e o cabeçote entram à parte, em Custos fixos e mão de obra. Em outra máquina a manutenção não entra no custo do produto.",
      velocidade:
        "Produção média por hora do catálogo. Agenda e capacidade usam este número. O custo usa a velocidade de cálculo da máquina quando ela está preenchida, e senão este número. Na Plotter i1600 a velocidade de cálculo é menor, por margem de segurança.",
    },
  },
  "/maquinas-agenda": {
    menu: "Reserva de horários das máquinas.",
    tela: "Agenda dos equipamentos. Evita duas ordens disputando a mesma máquina no mesmo horário.",
  },
  "/capacidade": {
    menu: "Quanto de cada máquina já está vendido na semana, e quanto ainda cabe.",
    tela: "Horas de cada máquina na janela escolhida: quantas existem, quantas já estão reservadas por OS e quanto sobra. Serve para responder o cliente no balcão, como em 'cabe para sexta?', sem chutar. Máquina sem custo por hora ou sem velocidade cadastrada aparece na lista de pendências, porque sem esses dois números a conta da hora não fecha.",
    campos: {
      horas_disponiveis:
        "Horas produtivas da máquina no mês, proporcionais aos dias úteis da janela. É o teto, não a promessa.",
      horas_reservadas: "Soma das reservas vivas (agendadas e em produção) na janela. É trabalho já vendido.",
      ocupacao: "Reservado dividido pelo disponível. Verde abaixo de 70%, âmbar de 70 a 95, vermelho acima.",
      velocidade: "Quanto a máquina produz por hora (m²/h). Sem ela o sistema não sabe transformar peça em tempo.",
      custo_hora:
        "Quanto a máquina custa por hora de uso, pela locação ou pela depreciação. A energia entra à parte. Na Plotter i1600 a manutenção também. Em outra máquina a manutenção não entra no custo do produto. Só aparece para quem vê financeiro.",
    },
  },
  "/onde-para": {
    menu: "Em qual etapa as ordens de serviço estão emperrando agora.",
    tela: "Cada OS aberta na etapa em que está e há quantos dias não sai dela. Mostra o gargalo do momento e quem precisa agir para destravar. Diferente do quadro de produção, que mostra onde o trabalho está: aqui o que importa é há quanto tempo ele está parado.",
    campos: {
      dias_parada: "Dias desde a última mudança de etapa desta OS. Conta do histórico, não da data de criação.",
      mediana: "O tempo do caso do meio da etapa. Um trabalho muito antigo não empurra este número sozinho.",
      gargalo: "A etapa com mais OS presas há mais de 7 dias. É por onde começar a destravar.",
    },
  },
  "/conflitos-agenda": {
    menu: "Reserva sobreposta, esquecida ou que não cabe no prazo prometido.",
    tela: "O que ainda pode dar errado na agenda das máquinas. O banco já recusa duas reservas vivas no mesmo horário da mesma máquina; esta tela mostra o resto, que a trava não vê: reserva esquecida em 'agendado' com a hora já passada, produção estourando o tempo previsto, reserva digitada à mão sem OS e prazo prometido que não cabe na fila.",
    campos: {
      reserva_esquecida:
        "Continua como 'agendado' com o horário já no passado. Ou a peça rodou e ninguém apontou, ou a máquina ficou parada.",
      sem_os: "Reserva digitada à mão, sem ordem de serviço. Segura a máquina sem ninguém saber de qual trabalho é.",
      prazo_que_nao_cabe: "A reserva termina depois da data prometida ao cliente. Ou antecipa a fila, ou avisa o cliente.",
    },
  },
  "/meta": {
    // O menu mostra este texto para quem tem preco.read OU financeiro.read — o
    // vendedor entra só com preço e nunca vê o ponto de equilíbrio. Por isso a
    // frase começa pelo que todo mundo vê e marca o resto como do financeiro:
    // prometer no menu um número que a tela vai esconder é o mesmo defeito de
    // mostrar zero por falta de permissão.
    menu: "Qual peça paga melhor a hora de máquina e, para quem vê financeiro, quanto falta para o mês empatar.",
    tela: "O mês em dois números. Primeiro o ponto de equilíbrio: quanto a gráfica precisa faturar para pagar o custo fixo com a margem que pratica — o que já entrou, o que está na oficina e o que falta. Depois o ranking de produtos por quanto cada um rende por hora de máquina, que é o que diz onde vale empurrar a venda. Sem acesso ao financeiro, só o ranking aparece.",
    campos: {
      custo_fixo: "Soma das contas a pagar que vencem neste mês. Não é a lista de custos fixos do custo real do produto.",
      margem_de_contribuicao:
        "O que sobra de cada real vendido depois do material com perda e falha, do imposto e de metade da taxa do cartão. É com isso que se paga o custo fixo.",
      meta_de_faturamento: "Custo fixo dividido pela margem de contribuição. Abaixo disso o mês fecha no prejuízo.",
      em_producao: "Trabalho já na oficina que ainda não foi concluído. Não conta como realizado, mas está a caminho.",
      margem_hora: "Quanto o produto deixa por hora de máquina ocupada. Preço alto com tempo longo pode render menos que peça rápida.",
    },
  },
  "/manutencao": {
    menu: "Manutenções preventivas e corretivas das máquinas.",
    tela: "Controle de manutenção: o que já foi feito, o que está previsto e quanto custou parar o equipamento. O horário bloqueia a máquina na agenda, e o gasto informado ao concluir vira conta a pagar.",
  },
  "/entregas": {
    menu: "Entregas e instalações agendadas.",
    tela: "Agenda de entrega e instalação. Registre data, responsável e a confirmação de quem recebeu.",
  },
  "/perdas": {
    menu: "Registro de desperdício de material na produção.",
    tela: "Perdas de produção por refile, erro de arte ou falha de impressão. É o que mostra quanto de material está indo para o lixo e em qual etapa.",
    campos: {
      motivo: "Por que o material foi perdido. Serve para atacar a causa que mais desperdiça.",
      quantidade: "Quanto de material foi perdido, na mesma unidade do estoque.",
    },
  },
  "/ocorrencias": {
    menu: "Problemas registrados durante os trabalhos.",
    tela: "Registro de problemas: atraso, retrabalho, reclamação. Ajuda a entender o que mais trava a produção.",
  },
  "/atendente-ensaio": {
    menu: "O atendente automático em teste, sem falar com cliente.",
    tela: "Escreva como um cliente e veja o que o atendente responderia, o que entendeu e a conta da tabela. A réplica passa as conversas reais por ele e mostra ao lado o que a equipe respondeu. Em Autoatendimento o cliente escolhe o produto e a medida, e o orçamento prévio espera a equipe aprovar. Nada sai pelo WhatsApp.",
  },
  "/preencher-pastas": {
    menu: "O que falta preencher nas pastas dos produtos.",
    tela: "Cada área tem a sua parte: a produção confirma a produtividade, o atendimento revisa o roteiro da IA e o financeiro preenche o NCM.",
  },
  "/processos": {
    menu: "O passo a passo de que os produtos são feitos.",
    tela: "Catálogo dos processos da casa, com etapa, preparação, pessoas e produtividade. O tempo de cada produto sai daqui.",
  },
  "/produtos": {
    menu: "Catálogo de produtos e serviços com preço.",
    tela: "Catálogo que abastece os orçamentos. Cada produto guarda unidade, custo médio e margem, e pode ter uma receita de materiais.",
    campos: {
      sku: "Código curto do produto, usado para achar rápido no orçamento.",
      unidade: "Como o produto é vendido: metro quadrado, unidade, hora.",
      custo_medio:
        "Custo do material digitado no cadastro. O custo real, com máquina, mão de obra e rateio, está em Preços por produto.",
      margem_minima:
        "Margem mínima do produto. No preço mínimo recomendado, em branco ou zero vale 30 por cento. No piso do preço por produto e na aprovação de pedidos, em branco vale zero, e o piso fica igual ao custo de material do cadastro.",
      materiais:
        "Materiais consumidos por unidade. É o que permite baixar o estoque automaticamente.",
    },
  },
  "/precificacao": {
    menu: "Simule custo, preço e margem de uma peça real com os números da casa.",
    tela: "Parte dos parâmetros da casa e de um produto ou material real (ficha, máquina e tempo) e mostra custo, preço sugerido pelo markup e margem, comparando com o preço de tabela. Este simulador usa a conta do orçamento: não leva a ocupação alvo, os extras da plotter nem o preço mínimo recomendado. Para o custo real e o preço mínimo de cada produto, use Preços por produto. Mudar um número aqui não grava nada; só o administrador grava um parâmetro na casa, e fica no histórico.",
  },
  "/tabela-de-precos": {
    menu: "Custo, venda final, venda para parceiro, margem e preço dos concorrentes, produto a produto.",
    tela: "Cada produto vira um cartão, separado por categoria, com foto (ou o ícone da categoria), custo, venda final, preço de parceiro, margem e uma régua que põe tudo na mesma escala: custo, piso da margem, nosso preço e os concorrentes. Clique no cartão para ver a ficha: do que o produto é feito (matéria-prima, máquina, mão de obra e indireto), preços, sugestões e concorrentes, e para trocar a foto. Marque até 4 cartões para comparar lado a lado. Só administrador, gerência e financeiro veem.",
    campos: {
      custo: "Por padrão, o custo digitado no cadastro do produto (o que o orçamento usa). Com 'Custo cheio', soma matéria-prima da receita, máquina, mão de obra e rateio indireto. O custo cheio não leva perdas, ocupação, imposto nem cartão. Para o custo real, veja Preços por produto.",
      venda_final: "Preço de tabela para o cliente final, por unidade de venda. Produto vendido por faixa de quantidade não tem um preço só.",
      lucro: "Preço menos custo, por unidade. A margem é o lucro dividido pelo preço, a margem sobre a venda, a mesma do semáforo do orçamento.",
      venda_parceiro: "Preço para parceiro ou terceirizado: o preço de parceiro do cadastro do produto. Sem ele, vale o desconto do nível de entrada do programa, o Bronze. É o mesmo preço que o parceiro vê no painel e que entra no orçamento dele.",
      concorrentes: "Preços que a equipe anotou, de até 3 concorrentes por tipo. 'Terceirizado' é a tabela que eles dão a parceiros; 'venda final' é a que dão ao cliente. Não se misturam.",
      nos_x_mercado: "Quanto o nosso preço está acima ou abaixo do concorrente mais barato e da média. Terceirizado deles compara com o nosso preço de parceiro; venda final compara com a nossa venda final.",
      sugestao: "Três caminhos, cada um com a conta. Bater é o concorrente mais barato menos R$ 1,50. Igualar é o mesmo preço. Piso da margem é o custo escolhido dividido por 1 menos a margem mínima do produto, uma conta simples, sem imposto, sem cartão e sem ocupação. O preço mínimo recomendado, em Preços por produto, é a conta completa. Em vermelho, quando a margem fica abaixo do mínimo do produto. Nada é gravado: é uma sugestão.",
    },
  },
  "/precos": {
    menu: "Uma linha por produto com custo real, preço do balcão, preço mínimo recomendado e margem líquida, para pedir a mudança de preço.",
    tela: "Cada linha é um produto ativo. O piso da margem é o custo de material do cadastro dividido por 1 menos a margem mínima. É uma conta simples, sem imposto, sem cartão e sem ocupação. A barra mostra a margem líquida e o risco marca a margem mínima do produto. Digite o preço novo e a linha mostra na hora o piso, a margem nova e o aviso. Propor preço nunca grava o preço: cria um pedido que espera aprovação em preços pendentes. Abaixo do piso o motivo é obrigatório, mas o banco não deixa o gerente aprovar um preço abaixo do piso: ele só pode recusar. O preço mínimo recomendado é a conta completa e é o número a seguir. Ele é o maior entre o multiplicador da regra de três, que se define em Custos fixos e mão de obra, vezes o material com perda e falha, e o piso do custo de produção, que já leva a ocupação alvo da casa. É recomendação e não trava o pedido. Toque em Como chegou para ler a conta de cada produto. Os números do alto filtram a lista, inclusive os abaixo do mínimo recomendado. Toque em Simular preço para arrastar o preço do custo real até o dobro do balcão e ver para onde vai cada real: material, máquina, mão de obra, rateio e ocupação, perdas e extras da plotter, imposto, cartão e lucro. Abaixo do simulador, o painel O que melhora o lucro ordena o que a gráfica pode fazer, pelo ganho em reais por unidade. Arrastar nunca grava preço: só o botão Propor este preço cria o pedido, e o gerente aprova. Só administrador e gerente pedem mudança; quem não vê custo não abre a tela.",
  },
  "/precos-pendentes": {
    menu: "Pedidos de mudança de preço, com o piso e a margem em barras, para aprovar ou recusar.",
    tela: "Cada cartão é um produto com um pedido de mudança de preço. Nenhum pedido nasce sozinho quando um preço cai. Cada pedido vem de uma proposta registrada pela equipe técnica ou do botão Propor preço em Preços por produto. Três barras na mesma escala mostram o piso da margem, a margem de hoje e a margem se o preço novo for aprovado. Vermelho é margem abaixo do mínimo do produto, amarelo é menos de cinco pontos acima dele e verde é cinco pontos ou mais acima. Toque no ponto de interrogação de cada barra para ler o que ela quer dizer. Aprovar grava o preço novo no produto e não mexe em orçamento. Recusar pede o motivo. Só administrador e gerente decidem; quem não vê custo não abre a tela.",
  },
  "/transferir-carteira": {
    menu: "Passar o que está em aberto de uma pessoa da equipe para outra.",
    tela: "Escolha de quem sai e quem recebe, confira as listas e só então confirme. Passam os clientes, os orçamentos em rascunho ou enviados, os leads em aberto, as conversas abertas e as tarefas por fazer. Orçamento aprovado, convertido, recusado ou vencido, ordens de serviço e histórico continuam como estão. Nenhum preço muda e nenhuma mensagem é enviada. Cada transferência fica registrada e pode ser desfeita no fim da tela. Só administrador e gestor.",
  },
  "/vendas-diretas": {
    menu: "Compras dos parceiros direto com a gráfica.",
    tela: "Cada compra direta de parceiro, com o total recalculado pela tabela do nível dele e a forma de pagamento: sinal de 50% (metade agora, restante na entrega) ou à vista. Com OS aberta, o link leva à produção; sem OS, converta o pedido em Orçamentos.",
  },
  "/parceiros-creditos": {
    menu: "Saldo de crédito de cada parceiro, os lançamentos e o que vence primeiro.",
    tela: "Cada parceiro com crédito aparece com o saldo e o vencimento mais próximo. Toque no parceiro para ver o livro: cada lançamento e o que ele pagou. O crédito de entrada vale na 1ª compra, até o teto do programa, e cada uso é abatido do crédito que vence primeiro. O quadro O que vence junta os créditos por dia de vencimento e diz quando o aviso aos responsáveis começa. O saldo é o mesmo do cartão Atendimento dos parceiros; se a soma do livro não bater com ele, a tela avisa e vale o saldo do banco. Esta tela só mostra: quem lança ou ajusta crédito usa a tela de Parceiros.",
  },
  "/aprovacoes": {
    menu: "O que o cliente aprovou, o que pediu ajuste e o que já foi entregue.",
    tela: "Situação de cada orçamento na visão do cliente. Junta três coisas que costumam ficar separadas: o status do orçamento, a resposta do cliente em cada arte e os pedidos de ajuste abertos no portal. Se aparecer 'Pediu ajuste', não mande produzir.",
  },
  "/metragem": {
    menu: "Metros quadrados por cliente: orçado, aprovado e produzido.",
    tela: "Quanto cada cliente já orçou, aprovou, colocou em ordem de serviço e quanto ainda falta produzir. 'Aprovado sem OS' é trabalho vendido que ainda não entrou na produção — normalmente é aí que o dinheiro trava.",
  },
  "/materiais": {
    menu: "Estoque de materiais, com saldo e custo unitário.",
    tela: "Materiais em estoque com saldo, custo unitário e ponto de reposição. O saldo cai sozinho quando a produção baixa material.",
    campos: {
      estoque_minimo: "Quando o saldo chega nesse número, o sistema avisa para comprar.",
      custo_unitario: "Quanto custa uma unidade do material. Base do custo de cada trabalho.",
    },
  },
  "/custos-producao": {
    menu: "Valor da hora da equipe e os parâmetros que formam o preço.",
    tela: "Custo de mão de obra por função, custos fixos da gráfica e parâmetros da casa. Os custos fixos, como aluguel, plotter, ocupação alvo e multiplicador da regra de três, formam o custo real e o preço mínimo, e o administrador, o gestor e o financeiro confirmam. Os parâmetros da casa são markup, imposto, taxa de cartão, perda de refile e falha de produção, e só o administrador altera. Quatro deles entram direto na conta da Meta do mês: mudar aqui muda quanto a gráfica precisa faturar para empatar.",
    campos: {
      encargos: "FGTS, 13º, férias e provisão de rescisão sobre o salário-hora. Encargo em 0% faz o bloco de mão de obra sair menor do que o que sai do bolso.",
      parametros_da_casa:
        "Os dez números que formam preço e medem resultado. Só o administrador altera; a equipe vê, porque entender de onde sai o preço ajuda a explicar o orçamento ao cliente.",
    },
  },
  "/movimentacoes": {
    menu: "Entradas e saídas de material do estoque.",
    tela: "Histórico de estoque: tudo que entrou, saiu ou foi ajustado, com data, responsável e trabalho de origem.",
    campos: {
      tipo: "Entrada soma ao saldo, saída subtrai e ajuste corrige uma contagem errada.",
      quantidade: "Quantidade movimentada, na unidade do material.",
    },
  },
  "/financeiro": {
    menu: "Contas a receber, a pagar e pagamentos.",
    tela: "Controle do dinheiro: o que já entrou, o que está pendente e o que venceu. Confirmar um pagamento lança no caixa e só sai de lá por estorno.",
    campos: {
      meta_pct_ouro:
        "Percentual do bruto de cada OS paga do mês que a pessoa ganha ao bater a meta. Vale para todas as OS do mês, não só as acima da meta.",
      meta_pct_diamante:
        "Percentual que substitui o do Ouro quando a pessoa chega ao Diamante. Não pode ser menor que o do Ouro.",
      meta_diamante_em:
        "Em quantos % da meta começa o Diamante. 150 significa vender uma vez e meia a meta (R$ 30 mil para uma meta de R$ 20 mil).",
      "comissões":
        "Geradas sozinhas quando a OS é paga, sobre o bruto da OS, com o % de quem trouxe a venda. Pague no fechamento e marque como paga; não gera lançamento em contas a pagar.",
    },
    acoes: {
      registrar: "Lança um pagamento recebido e abate do saldo pendente.",
      estornar: "Desfaz um pagamento confirmado, deixando o registro do estorno.",
    },
  },
  "/a-receber": {
    menu: "Quanto cada cliente ainda deve e o que já venceu.",
    tela: "O que a gráfica já entregou e ainda não recebeu, cliente por cliente e parcela por parcela. A conta nasce sozinha quando o orçamento vira ordem de serviço, com as parcelas da condição de pagamento combinada. Ao confirmar o recebimento de uma parcela, o próprio banco move a conta para parcial ou recebida — esse status não é digitado por ninguém.",
    campos: {
      a_receber: "Soma do que ainda falta entrar nas contas em aberto. Não conta o que já foi recebido.",
      vencido:
        "A parte do 'a receber' cuja data de vencimento já passou. É o número que vira cobrança hoje.",
      // A soma é do valor COMBINADO das parcelas já baixadas, não do que o
      // extrato mostra: a baixa fecha a parcela inteira mesmo se o valor
      // digitado for menor. Dizer "quanto entrou" seria mentir sobre dinheiro.
      recebido:
        "Soma das parcelas já baixadas, pelo valor combinado delas. Somado ao 'a receber', dá o valor total vendido — confira sempre contra o extrato do caixa.",
      vencimento:
        "Data combinada de cada parcela. Vem da condição de pagamento do orçamento no momento da conversão em OS.",
      parcela:
        "Cada pedaço do pagamento combinado. A conta só fica recebida quando a última parcela cai.",
    },
    acoes: {
      dar_baixa:
        "Registra o recebimento de uma parcela: lança o pagamento, marca a parcela como paga e fecha a conta quando for a última. Só financeiro e administrador. Atenção: a baixa quita a parcela INTEIRA, mesmo que você digite um valor menor — se o cliente pagou só uma parte, não dê baixa, porque o resto sai da cobrança e ninguém mais vê.",
      todas:
        "Mostra também as contas já quitadas, para conferir histórico. O padrão é listar só o que está em aberto.",
    },
  },
  "/fluxo-caixa": {
    menu: "Saldo das contas e movimento de caixa.",
    tela: "Caixa e contas bancárias. Mostra o saldo real das contas e o previsto com base no que ainda vai entrar e sair.",
    campos: {
      projecao:
        "O lançado até hoje, mais o que vence nos próximos 90 dias. Vendas novas não entram.",
      saldo_inicial:
        "Saldo da conta na data em que você começou a usar o sistema. Serve de ponto de partida.",
      conta: "A qual conta bancária o lançamento pertence.",
    },
    acoes: {
      importar: "Lê o extrato do banco e traz os lançamentos, sem repetir o que já foi importado.",
    },
  },
  "/relatorios": {
    menu: "Relatórios de vendas, produção e resultado.",
    tela: "Relatórios do período: vendas, produção, margem e desperdício. Use os filtros de data para comparar meses.",
  },
  "/portal-cliente": {
    menu: "O que o cliente vê quando entra com o login dele.",
    tela: "Os pedidos do cliente: situação, previsão, valor do pedido, arte para aprovar, arquivos e documentos; ele manda arquivo, comprovante e mensagem por aqui. Para o cliente sem login, gere o link na ficha do cliente, aba Portal.",
  },
  "/pos-venda": {
    menu: "Pesquisa de satisfação e retorno do cliente.",
    tela: "Pesquisa de satisfação depois da entrega. Enviar manda ao WhatsApp do cliente um link para ele dar a nota; a resposta aparece aqui.",
  },
  "/producao-3d": {
    menu: "Rodadas de impressão 3D de cada OS e baixa do filamento.",
    tela: "As rodadas de impressão 3D de cada OS. Em Registrar rodadas você informa quantas saíram de uma vez, e o filamento sai do estoque. A que falhou volta para a fila.",
  },
  "/usuarios": {
    menu: "Cadastro da equipe e níveis de acesso.",
    tela: "Pessoas com acesso ao sistema. O perfil define o que cada uma enxerga e pode fazer.",
    campos: {
      "comissão":
        "Percentual sobre o bruto da OS que a pessoa ganha quando traz uma venda. Cada 1 ponto aqui tira 1 ponto da margem daquela OS. Só admin e gestor alteram.",
      perfil:
        "Define o acesso: administrador vê tudo; vendedor vê comercial; operador vê produção.",
      email: "É o login da pessoa. A senha inicial é enviada para esse endereço.",
      // Painel "Permissões" de cada pessoa (exceções por pessoa, 06/10/2026).
      motivo:
        "Por que esta pessoa fica diferente do papel dela. Vai para o histórico com o seu nome e a data — é o que explica a exceção daqui a seis meses.",
      vale_ate:
        "Vencer: no fim do dia escolhido (horário de Belém) a exceção para de valer sozinha e a pessoa volta ao que o papel dá. Em branco, vale até alguém desfazer.",
      ainda_nao_faz_nada:
        "Nenhuma regra do banco, nenhuma tela e nenhum botão confere esta permissão hoje. Dar ou tirar não muda nada até ela ser ligada a alguma coisa.",
      so_o_papel:
        "Dar e tirar valem em tudo o que o sistema confere por permissão: menu, botões e as regras do banco. Algumas regras ainda olham só o papel da pessoa — cadastrar e apagar cliente, por exemplo — e nelas a exceção não muda nada.",
      do_papel: "Vale porque um papel da pessoa dá. Muda para todo mundo do mesmo papel na Matriz de permissões.",
    },
    acoes: {
      novo: "Cria o acesso de uma nova pessoa e gera a senha inicial.",
      excluir: "Remove o acesso. Você não pode excluir a si mesmo.",
      permissoes: "Ver o que esta pessoa pode fazer, de onde vem cada permissão, e dar ou tirar uma só dela.",
      dar: "Dar: a pessoa passa a ter esta permissão mesmo que o papel dela não tenha. Vale só para ela; os colegas do mesmo papel não mudam.",
      tirar: "Tirar: a pessoa perde esta permissão mesmo que o papel dela tenha. Vale só para ela; os colegas do mesmo papel continuam com ela.",
      desfazer: "Desfazer: apaga a exceção e a pessoa volta a ter só o que o papel dá.",
    },
  },
  "/matriz-permissoes": {
    menu: "O que cada perfil pode ver e fazer.",
    tela: "Tabela de permissões por perfil: ligar uma permissão aqui vale para todo mundo daquele papel, e só o administrador muda. Para uma pessoa só, use Permissões na lista da equipe.",
  },
  "/casos-de-uso": {
    menu: "Passo a passo das rotinas do dia a dia.",
    tela: "Roteiros das rotinas mais comuns, do primeiro contato à entrega, mostrando qual tela usar em cada passo.",
  },
  "/mapa-sistema": {
    menu: "Como as telas e os dados se conectam.",
    tela: "Mapa das ligações entre cadastros, orçamentos, produção, estoque e financeiro. Bom para entender o efeito de cada mudança.",
  },
  "/logs": {
    menu: "Histórico de quem fez o quê no sistema.",
    tela: "Auditoria: registro de alterações importantes, com autor, data e o que mudou. O administrador também vê os erros que a equipe encontrou nas telas.",
  },
  "/configuracoes-api": {
    menu: "Token pessoal para ler os dados da gráfica de fora do sistema.",
    tela: "Gere um token pessoal para Claude, planilha ou outro programa ler clientes, orçamentos, OS e contas. É só leitura e vale com a sua permissão. O token aparece uma vez, na hora de gerar: guarde como senha. Revogar vale na hora.",
  },
  "/configuracoes-origem": {
    menu: "Quais anúncios trazem cliente final e quais trazem parceiro.",
    tela: "Ligue cada anúncio ao seu conjunto de anúncios. O tipo, cliente final ou parceiro, vale para o conjunto inteiro e é só uma etiqueta para a equipe. Trocar o criativo mantendo o mesmo anúncio não exige nada aqui. O preço de parceiro só vale para quem tem cadastro de parceiro.",
  },
  "/configuracoes-triagem": {
    menu: "Liga e desliga o robô de boas-vindas do WhatsApp e edita o que ele diz.",
    tela: "O robô de boas-vindas só responde quem escreveu primeiro, pede nome, CEP e telefone e nunca fala valor. Ele sobe um degrau por vez: ensaio, teste, parcial e ligada. O botão vermelho Desligar tudo para na hora. Os textos, o quadro de respostas e o horário são editados aqui, e o simulador mostra a conversa sem mandar nada a ninguém.",
  },
  "/configuracoes-agente": {
    menu: "Liga e desliga o agente que responde com as respostas aprovadas, simula uma pergunta e mostra como ele está indo.",
    tela: "O agente nunca escreve texto livre: só escolhe uma das respostas que você aprovou, palavra por palavra, ou passa a conversa para a equipe. Ele nunca diz preço, prazo, desconto nem orçamento, e na segunda pergunta de preço entrega à equipe. Sobe um degrau por vez: ensaio, teste, parcial e ligada. O botão vermelho Desligar tudo para na hora. Enquanto houver menos de 15 respostas aprovadas por tipo de contato, a tela avisa. O simulador mostra o que ele faria sem mandar nada a ninguém.",
  },
  "/configuracoes-agente-base": {
    menu: "Leia e aprove, uma por vez, as respostas que o agente poderá usar depois.",
    tela: "Cada pergunta frequente tem uma resposta proposta, que nasce como rascunho. Só o dono aprova, uma de cada vez, e se alguém mudar uma letra da resposta aprovada ela volta a rascunho. Nenhuma resposta fala preço, prazo em número, desconto nem orçamento. O agente ainda está desligado: aprovar não muda o que nenhum contato recebe. O ensaio mostra qual resposta aprovada serviria para uma pergunta.",
  },
  "/configuracoes-empresa": {
    menu: "Dados da empresa usados nos documentos.",
    tela: "Nome, CNPJ, endereço, telefones e logotipo que aparecem no orçamento e na ordem de serviço impressos.",
  },
  "/configuracoes": {
    menu: "Seu nome, telefone, foto e senha.",
    tela: "Seu cadastro: o nome que sai no orçamento enviado ao cliente, o telefone, a foto do Quadro de produção e a troca de senha. Quem administra vê também os dados da empresa e os parâmetros da casa.",
  },
  "/compras": {
    menu: "Pedidos ao fornecedor, com vários materiais, e o recebimento no estoque.",
    tela: "O material que falta vira pedido, com quantos materiais precisar, e o pedido recebido entra no estoque com lote e custo médio e lança a conta a pagar, com o vencimento informado na hora. O que está abaixo do mínimo aparece no alto, separado por fornecedor, para abrir o pedido já preenchido. O rascunho do 'Comprar o que falta' da OS é revisado e registrado aqui. Cancelar pede um motivo.",
  },
} satisfies Record<string, DicasTela>;

export type RotaComDica = keyof typeof dicas;

/** Dica do menu para uma rota, quando existir. */
export function dicaMenu(rota: string): string | undefined {
  return (dicas as Record<string, DicasTela>)[rota]?.menu;
}

/** Dica do título da tela, quando existir. */
export function dicaTela(rota: string): string | undefined {
  return (dicas as Record<string, DicasTela>)[rota]?.tela;
}

/**
 * Dica de uma entrada do menu que junta várias telas (o "hub" do WhatsApp, da
 * Impressão 3D…): a frase da tela para onde o clique leva e, depois, as outras
 * telas que moram atrás da mesma entrada — sem isso, quem procurava "Leads"
 * não teria como saber que ele mora dentro de Funil de vendas.
 */
export function dicaDoItemDoMenu(rota: string, outrasTelas: readonly string[] = []): string | undefined {
  const base = dicaMenu(rota);
  if (outrasTelas.length === 0) return base;
  const lista =
    outrasTelas.length === 1
      ? outrasTelas[0]
      : `${outrasTelas.slice(0, -1).join(", ")} e ${outrasTelas[outrasTelas.length - 1]}`;
  return [base, `Aqui também: ${lista}.`].filter(Boolean).join(" ");
}

/** Textos do próprio menu lateral: a busca e as contagens ao lado dos itens. */
export const dicasDoMenu = {
  busca:
    "Procure qualquer tela que você abre pelo nome — o nome antigo do menu também vale. Atalho: Ctrl+K (⌘K no Mac).",
  contagemFalhou: "Não deu para contar agora. A contagem tenta de novo sozinha em alguns minutos.",
  /** Completa a frase "N …" ao lado do item. */
  contagens: {
    avisosPendentes: "avisos ao cliente esperando envio (sem contar os órfãos)",
    pediuAjuste: "orçamentos em que o cliente pediu ajuste",
    parcelasVencidas: "parcelas vencidas e ainda não recebidas",
    osAtrasadas: "ordens de serviço atrasadas",
    artesAguardando: "artes aguardando aprovação",
  },
} as const;

/**
 * Normaliza o rótulo para casar com a chave da dica.
 *
 * As telas passam o texto do rótulo como está na interface ("Custo unitário
 * (R$) *"), então tiramos acento, asterisco, unidade entre parênteses e
 * espaços. Assim a mesma dica serve para variações de escrita do mesmo campo.
 */
function chave(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/[*:]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
}

function buscar(mapa: Record<string, string> | undefined, termo: string): string | undefined {
  if (!mapa) return undefined;
  const alvo = chave(termo);
  if (mapa[alvo]) return mapa[alvo];
  for (const [k, v] of Object.entries(mapa)) if (chave(k) === alvo) return v;
  return undefined;
}

/** Dica de um campo específico de uma tela. */
export function dicaCampo(rota: string, campo: string): string | undefined {
  return buscar((dicas as Record<string, DicasTela>)[rota]?.campos, campo);
}

/** Dica de uma ação (botão) de uma tela. */
export function dicaAcao(rota: string, acao: string): string | undefined {
  return buscar((dicas as Record<string, DicasTela>)[rota]?.acoes, acao);
}

/** Calculadora 3D: o preço só aparece com os quatro dados que definem o custo (05/11/2026). */
export const DICA_PRECO_3D_INCOMPLETO = "Informe impressora, filamento, peso e tempo para calcular o preço.";

/**
 * "Enviar PDF ao cliente" (12/11/2026): o mesmo botão no orçamento, na OS, no orçamento 3D, na prévia
 * do PDF e no painel da conversa. O texto diz o que sai e que só sai com o clique de uma pessoa.
 */
export const DICAS_DO_PDF_AO_CLIENTE = {
  orcamento:
    "Manda o PDF do orçamento (via do cliente) na conversa dele, pelo WhatsApp da gráfica, com o link para aprovar. O Pix do sinal segue depois. Só sai quando você aperta.",
  os: "Manda o PDF da ordem de serviço (via do cliente, com valores) na conversa dele, pelo WhatsApp da gráfica. Só sai quando você aperta.",
  orcamento_3d:
    "Manda o PDF do orçamento 3D (via do cliente) na conversa dele, pelo WhatsApp da gráfica. Só sai quando você aperta.",
  desconectado: "Reconecte o WhatsApp no Monitor",
  enviando: "Enviando. Espere o aviso dizendo se saiu.",
  gerando: "Montando o PDF da via do cliente.",
  esperando_o_pdf: "Espere o documento terminar de montar.",
} as const;

/* ===================================================================== */
/* Caixa do WhatsApp, onda 1 (12/11/2026). Cada construtor escreve SÓ no   */
/* bloco com o nome dele. Fora dos blocos, só a MOLDURA mexe, e só na      */
/* entrada "/whatsapp" do objeto `dicas` (a frase da tela e a nova_conversa */
/* citam a tecla N, que sai).                                              */
/* ===================================================================== */

/* ---- início MOLDURA ---- */
/** Dicas da moldura e da lista de conversas. */
export const DICAS_WA_MOLDURA: Record<string, string> = {
  conexao:
    "O ponto ao lado de Conversas diz se o WhatsApp da empresa está conectado e recebendo mensagens. Se não estiver, quem administra o WhatsApp resolve no Monitor.",
  atalhos:
    "Os atalhos do teclado estão no menu de três pontos: Enter envia, Shift e Enter quebram a linha, Esc fecha a conversa.",
  filtro_de_fila:
    "Mostra só as conversas de uma fila. O número é de conversas abertas; o relógio, de clientes esperando resposta.",
};
/* ---- fim MOLDURA ---- */

/* ---- início CONVERSA ---- */
/** Dicas do cabeçalho da conversa, das mensagens e da caixa de resposta. */
export const DICAS_WA_CONVERSA: Record<string, string> = {
  dados_do_contato: "Abre os dados do contato: cliente, orçamentos, ordens de serviço, atendimentos e etiquetas.",
  orcamento: "Cria um orçamento com o pedido desta conversa. Antes, confere se já não há um rascunho.",
  buscar: "Procura uma palavra nas mensagens que já estão carregadas nesta conversa e mostra uma por vez.",
  mais_acoes: "Transferir, marcar pendente, arquivar, criar OS, vincular a um cliente e os atalhos do teclado.",
  mais_na_caixa: "Anexar documento ou foto (até 10 MB), criar orçamento ou escrever uma nota interna que só a equipe vê.",
  respostas_rapidas: "Textos prontos da empresa. Digitar / no começo da caixa também abre a lista.",
  enviar: "Envia a mensagem. O Enter também envia; no celular o Enter quebra a linha e o envio é por este botão.",
  descer: "Vai para a mensagem mais recente da conversa.",
  assumir: "Assume esta conversa: você passa a ser a responsável. Se for de outra pessoa, pede confirmação antes.",
  resolver: "Marca a conversa como resolvida e pergunta o motivo. Se o cliente escrever de novo, ela volta para a lista.",
  reabrir: "Volta esta conversa para as abertas.",
};
/* ---- fim CONVERSA ---- */

/* ---- início MIDIA ---- */
/** Dicas da mídia na bolha (documento, tocador de voz, visor de fotos). */
export const DICAS_WA_MIDIA: Record<string, string> = {
  velocidade: "Muda a velocidade do áudio: 1x, 1,5x e 2x. A voz não fica fina nem grossa.",
  posicao: "Toque na barra para pular para aquele ponto. As setas do teclado andam 5 segundos.",
  abrir: "Abre o arquivo em outra aba, no tamanho real.",
  baixar: "Guarda o arquivo no aparelho, com o nome que o cliente mandou.",
};
/* ---- fim MIDIA ---- */

/* ---- início GAVETA ---- */
/** Dicas dos dados do contato e dos diálogos de trabalho. */
export const DICAS_WA_GAVETA: Record<string, string> = {
  atendimentos:
    "Cada vez que o cliente volta a escrever depois de a conversa ser resolvida, abre um atendimento novo, com número próprio. O atual mostra há quanto tempo está aberto e em quanto tempo houve a primeira resposta.",
  etiquetas:
    "Marcas livres para achar a conversa depois, como Arte, Pagamento ou Entrega. Ficam gravadas na conversa e valem para todos da equipe.",
};
/* ---- fim GAVETA ---- */
