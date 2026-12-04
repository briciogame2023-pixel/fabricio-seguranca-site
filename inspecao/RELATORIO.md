# Relatório — transformação visual do Inspeções SSMA

Estado: **publicado no artefato existente** (versões 85 e 86, banco e permissões preservados). Testado localmente com banco simulado.

## 1. Páginas reformuladas
As 57 telas do app herdam a nova identidade (tokens + componentes + shell). 54 renderizam sem erro; as 3 restantes
(`ident`, `quest`, `resumo`) só abrem com uma inspeção em andamento — o mesmo comportamento do original.
Reestruturação **por tela** (reorganizar blocos de cada uma das ~57 telas) ainda **não** foi feita: a mudança é de linguagem
visual, hierarquia e componentes, não de layout individual.

## 2. Componentes criados ou atualizados
- Design System "Sentinela": paleta verde-floresta + lima, estados (ok/alerta/erro/info), tipografia (Bricolage Grotesque + Public Sans), escala de espaços, raios, sombras, movimento; tema claro e escuro.
- Sidebar corporativa: grupos recolhíveis, item ativo, recolher para ícones com tooltips, perfil e Sair no rodapé.
- Cabeçalho: busca de telas (Ctrl+K, respeita permissões), notificações com contador, configurações (tema, tamanho do texto, perfil, sair), perfil.
- Trilha de página com breadcrumb e título; botão Voltar.
- Botões (primário, secundário, perigo, pequeno, carregando), seletores/abas, filtros, KPIs com barra de estado, cards de gráfico, listagens, chips/badges, formulários com foco e erro, tabelas, modais, toasts, esqueleto de carregamento, navegação inferior móvel.
- Ícones: emoji do app trocados por Lucide (mesmo traço); gráficos com paleta alinhada.

## 3. Melhorias de UX/UI
Menu persistente no desktop (antes: gaveta), busca rápida, breadcrumbs, agrupamento colapsável, entrada discreta das páginas, esqueleto no carregamento,
foco/Esc/Tab preso em modais, skip-link "Ir para o conteúdo".

## 4. Responsividade
Desktop ≥1000px: sidebar fixa. Tablet/celular: gaveta + barra inferior, busca oculta. **Sem rolagem horizontal em 390, 820, 1024 e 1440 px em 50 telas.**

## 5. Testes executados (ambiente local com banco simulado)
| Teste | Resultado |
|---|---|
| Percurso das 57 telas | 54 OK; 3 dependem de estado (igual ao original); 0 erros novos |
| 25 checagens de interação (sidebar, tooltip, Ctrl+K, tema, persistência, menu móvel, Esc, teclado) | 25/25 (1 oscilação de tempo em 1 de 5 rodadas, não reproduzida) |
| axe-core WCAG 2.x A/AA, 25 telas × claro/escuro | 1 achado restante (abaixo) |
| Estouro horizontal, 4 larguras × 50 telas | 0 |

## 6. Problemas encontrados e pendências
Bugs do **original** corrigidos: ícones 24×24 sem tamanho que quebravam a Ergonomia 360° (SVG preto gigante); aba "undefined AET"; gráficos, selects e abas sem nome acessível.
Pendências / limites honestos:
- Publicado com autorização do dono do artefato; a cópia intacta do original está em `original/` e o histórico de versões do artefato permite voltar.
- Autenticação, permissões, regras de negócio e banco **não foram alterados**. Mas o teste usou banco **simulado e vazio**: login real, dados reais, formulários completos com dados e fluxos de ponta a ponta **não foram testados**.
- Fontes (Google Fonts) não carregaram no ambiente de teste (sem rede); a renderização com as fontes finais não foi vista.
- 1 contraste insuficiente: rótulo colorido de categoria nas Etiquetas SIM (cor vem dos dados).
- Tabelas com busca/ordenação/paginação e formulários em etapas **não** foram reconstruídos; ganharam só o novo visual.
- Dashboard: nova linguagem visual, mas sem indicadores novos (sem inventar dados).
- Conformidade WCAG 2.2 AA: verificação automática apenas; falta revisão manual com leitor de tela.


---

# Dashboard executivo (Painel geral > aba "Executivo")

Implementado em `design/dashboard.js` + `design/dashboard.css`. Usa apenas dados reais já carregados (inspeções e ações) e as mesmas
funções de filtro do painel original. O painel anterior (acidentes, OCS, DDS, ranking) continua inteiro na aba **Detalhado**.

## O que existe no banco e o que não existe
| Pedido | Situação |
|---|---|
| Total / realizadas / concluídas | **Inspeções realizadas**: o app só grava a inspeção ao concluir, então total = realizadas = concluídas (um indicador só) |
| Pendentes / em andamento | **Não exibidos**: não existem no banco. O rascunho fica só no aparelho de quem iniciou; aparece em "Aguardando conclusão" |
| NC identificadas / tratadas | Exibidos. NC tratada = NC cuja ação vinculada (`acaoId`) foi concluída. NC com ação excluída não entra |
| Ações vencidas, taxa de conformidade | Exibidos (mesmas regras do app: prazo vencido e não concluída; conformes ÷ aplicáveis) |
| Extras compatíveis | Ações em andamento e ações concluídas (com % no prazo) |

## Blocos
Situação geral (semáforo com regra explícita) → 7 indicadores → evolução das inspeções, índice de conformidade (anel + tendência), distribuição por categoria e por área (alternáveis), NC por classificação (tipo de risco), pendências por responsável, situação e evolução dos planos de ação → atividade recente (últimas inspeções, últimas irregularidades, ações atualizadas, aguardando conclusão).
Filtros: período, categoria (ferramenta), área, responsável, status das ações; chips removíveis e "Limpar tudo". Clicar em um responsável, área ou mês filtra o painel.
Regra do semáforo: crítica se conformidade < 80% ou > 20% das ações abertas vencidas; atenção se conformidade < 90% ou qualquer ação vencida; senão sob controle.

## Testes (dados sintéticos, só no ambiente de teste — `tools/make-seed.py`; nada disso vai para o app)
- 40 verificações automáticas em `tools/run-dashboard.js`, incluindo recálculo independente dos 7 indicadores direto dos dados brutos (todos iguais) e dos resultados de cada filtro.
- Estado vazio sem dados: mostra "Sem dados no período", zeros e "—"; nenhum número inventado.
- axe-core (WCAG 2.x A/AA): 0 violações no painel Executivo e na aba Detalhado, claro/escuro, 1440 e 390 px.
- Sem rolagem horizontal no celular. Sem erros de console.

## Limites
- Validado com dados sintéticos; **não** foi visto com os seus dados reais.
- O filtro de status vale para ações e NC; inspeções e conformidade seguem período, categoria e área (aviso na tela quando o filtro está ativo).
- "Responsável" cobre ações (responsável da ação) e inspeções (inspetor, responsável pela área ou responsável de uma NC).
- Dois indicadores pedidos (pendentes e em andamento) dependem de uma mudança no app (gravar a inspeção ao iniciar). Não fiz: altera regra de negócio e banco.


---

# Revisão do dashboard e dos indicadores (unslop)

Escopo: painel Executivo e os componentes de indicador do app inteiro (cartões de número, cartões de gráfico, resumo de dias sem acidente). Menu lateral e demais telas ficaram como estavam.
Direção: calmo, exato, atento a prazo. Um gráfico principal, o resto em neutros, vermelho só para o que venceu.

- **Hierarquia:** a conformidade por mês virou o gráfico principal, desenhado em escala com a meta de 90% e interpolação que nunca ultrapassa os valores reais. Os seis números ficaram numa faixa única com divisórias, em vez de sete cartões iguais.
- **Cor:** rosca multicolor e anel trocados por listas ordenadas com barra fina e uma barra de proporção. O acento marca só o primeiro item e o mês mais recente; vermelho só em ação vencida. Rótulos de gráfico e números em cinzas da mesma rampa.
- **Assinatura:** um ponto de status vermelho aparece apenas ao lado de ações vencidas.
- **Tipografia:** rótulos em minúsculas, números em peso 500, títulos em 600, sem caixa-alta espaçada. Vale também para os cartões de indicador das outras telas.
- **Removidos:** faixa colorida nas laterais dos cartões, barras de progresso dentro de cartões, gradiente de uma cor para outra nas barras, chips coloridos de status (viraram texto).
- **Espaços:** na grade de 4px nos blocos novos.
- **Testes:** 41 verificações do dashboard (agora independentes da data), 0 violações de acessibilidade (axe, claro/escuro, desktop/celular), sem rolagem horizontal, mesmas telas renderizando.
- **Limite:** o teste usa dados sintéticos; o layout com os seus dados reais ainda não foi visto.


---

# Revisão completa do app (unslop) — base: versão ao vivo de 26/11

Direção: sóbrio, exato, direto. Neutros grafite (o cinza do logo SIM). O verde-lima do logo SIM é o único acento, raro. Vermelho só para o que venceu (ponto de status, assinatura do produto).
Decisões do dono: menu sólido no lugar do vidro; publicar sobre o artefato existente.

## Medido nas 45 telas, antes → depois
| Item | Antes | Depois |
|---|---|---|
| Elementos com peso 700/800 | 2.259 | 204 (rótulos dentro de gráficos SVG) |
| Rótulos em caixa-alta | 124 | 0 |
| Emoji usados como ícone | 30 | 0 (ícones de linha Lucide) |
| Elementos em formato de pílula | 903 | 0 |
| Raios de borda diferentes | 11 | 8 |
| Sombras | 100 | 1 |
| Campos sem rótulo acessível | 10 | 0 |
| Controles abaixo de 40 px no celular | 78 | 5 |
| Cores de texto diferentes | 14 | 11 |
| Tamanhos de fonte diferentes | 26 | 17 (os demais são texto de gráficos SVG) |

## O que mudou
- **Menu:** sólido. Barra lateral fixa no computador (recolhível, com tooltips), barra inferior simples no celular. Logo real da SIM. Busca Ctrl+K e configurações.
- **Botões:** um primário (verde-lima com texto escuro), um secundário (contorno), um discreto. Só o primeiro botão de um grupo é primário.
- **Filtros:** um desenho só em todas as telas (seleção retangular, abas sublinhadas rolando na horizontal quando são muitas).
- **Questionário:** respostas neutras até serem escolhidas; escolhida vira verde ou vermelho discreto, e a pergunta não conforme ganha contorno vermelho.
- **Indicadores:** cartões de número sem faixa colorida, sem cores decorativas; vermelho só quando significa problema.
- **Situação de ações:** etiqueta discreta; o ponto vermelho aparece só em ação vencida.
- **Ergonomia 360°:** corrigido o triângulo preto gigante (ícones sem tamanho) e a aba "undefined AET".
- **Dashboard:** executivo com um gráfico principal (conformidade por mês), faixa de números e atividade recente; o painel anterior ficou na aba Detalhado.
- **Tipografia:** uma família (Public Sans), pesos 400, 500 e 600, sem caixa-alta espaçada.

## Testes
25 de 25 nas interações, 41 de 41 no dashboard, 0 violações de acessibilidade no dashboard, 1 contraste restante nas Etiquetas SIM (cor da etiqueta física, vem do dado), sem rolagem horizontal em 390, 820, 1024 e 1440 px, as mesmas telas renderizando.

## Limites
- Testado com dados sintéticos e login simulado; fluxos reais com os dados da empresa não foram vistos.
- Textos dentro de gráficos SVG (feitos pelo JavaScript do app) mantêm os tamanhos originais.
- A lógica, as permissões, o banco e a ordem das telas não foram alterados.


---

# Menu e botões em vidro (pedido do dono, 03/12)

Troca do menu sólido pelo efeito de vidro ("glass", estilo Expo/iOS) no **menu e nos botões**; cartões e conteúdo continuam planos.
Base: versão ao vivo de 03/12 (que traz o Painel geral "estilo Dala", preservado na aba Detalhado).

- **Menu:** lateral flutuante em vidro no computador (recolhível), cápsula flutuante em vidro no celular, cabeçalho e trilha translúcidos, popover, busca (Ctrl+K) e diálogos em vidro.
- **Botões:** primário em verde-lima translúcido; secundário em vidro neutro; abas, filtros e respostas do questionário com o mesmo visual **sem desfoque** (para a tela não pesar).
- **Ajustes:** tudo nas variáveis `--glass-*` em `design/componentes.css`. Sem suporte a desfoque, ou com "reduzir transparência" ligado, cai para sólido.
- **Aba Detalhado (Dala):** o menu e o cabeçalho passam para o tema escuro quando ela está aberta, para combinar com o painel preto.
- **Contraste:** o botão primário é 94% opaco (a 74% falhava o mínimo de 4,5:1 sobre fundo preto).
- **Testes:** 25 de 25 nas interações, 41 de 41 no dashboard, sem violações de acessibilidade além da etiqueta de cor das Etiquetas SIM, sem estouro de tela.
- **Decisão pendente:** o Painel geral em estilo Dala (fundo preto, botão roxo) convive com o Executivo; se for para ficar só um, é só dizer.

## Painel executivo animado no Executivo (dez/2026)
- A aba **Executivo** do Painel geral ganhou o palco escuro em vidro (`.pxe`) do painel de demonstração, alimentado só pelos dados reais (INSP/ACOES) e respeitando todos os filtros.
- Entrada: tela de carregamento (~1 s), anel de conformidade com marca da meta de 90 %, linha mensal que se desenha, números que sobem, minigráficos, rosca de ações, barras e mapa de calor que aparecem em cascata.
- Interação: passar o mouse no mapa de calor, no ranking de áreas ou na linha liga os gráficos (guia do mês, linha tracejada da área). Clique no mapa filtra a área.
- Só anima na primeira abertura e quando os dados mudam; ao redimensionar fica estático. `prefers-reduced-motion` e `prefers-reduced-transparency` desligam animação e vidro.
- Sem dados inventados: variação vs mês anterior só aparece com dois meses avaliados; sem inspeções, mostra "—".
- Testes: dashboard 42/42, interações 25/25; axe do painel sem violações novas (restam 4 de contraste na navegação inferior móvel, preexistentes).
- Cores: o painel usa só os tokens do app (grafite, verde-SIM, vermelho apenas para vencido); sem paleta própria. Mapa de calor: vermelho <80 %, âmbar 80–90 %, verdes ≥90 %, com texto escolhido por contraste.
- Painel geral "Detalhado" (antigo Dala preto): bloco de estilo escuro removido; segue o mesmo padrão claro do app.
- Fonte de números: Sora (Google Fonts) além da Public Sans.

## Teste da biblioteca Liquid Glass (ybouane/liquidglass 1.0.3, MIT) — experimental, desligada por padrão
- Embutida em `design/vendor/liquidglass.bundle.js` (98 KB) e ativada só com `LIQUIDGLASS=1 python3 tools/build.py` (`design/liquidglass-camada.js`). O build normal e o artefato não a usam.
- Limites da biblioteca: o vidro precisa ser **filho direto** de uma raiz; ela rasteriza o restante da página (html-to-image) e desenha em WebGL. Por isso só serviu para menu lateral, topo e barra inferior; não serve para botões e filtros do conteúdo (aninhados e recriados a cada render).
- Resultado do teste: menu lateral ok mas sem efeito visível de refração; topo quebrou (captura falhou, barra estourou em branco); abrindo o HTML por duplo clique (file://) a captura de fontes falha; ~25 fps em renderização por software. Decisão: não ativar.

## Liquid Glass UI (guia bilalgursen/liquid-glass) — PRÉVIA, não publicada
- Kit copiado sem alterações em `glass-ui/kit/` (engine WebGL2, dom-snapshot, GlassLayer). Ilhas React em `glass-ui/src/ilhas.tsx` injetam `GlassLayer` por portal em botões, filtros e cards do app (HTML vanilla intacto).
- Build opcional: `IDENTIDADE=1 GLASSUI=1 python3 tools/build.py` → `dist/inspecoes-ssma.identidade.glassui*.html`. Build padrão (artefato publicado) não muda.
- Exige WebGL2; sem ele, o app segue com o vidro CSS. Menu lateral e barra superior ficam em azul sólido (vidro só nos botões deles).
- Fundo de formas planas (`#gl-fundo`) dá o que refratar. Demo: `dist/inspecoes-ssma.glassui.demo.html`.

## Design moderno (skills dashboard-design + unslop) — PRÉVIA, não publicada
- `design/moderno.css` (build: `IDENTIDADE=1 MODERNO=1 python3 tools/build.py`). Layout B: conformidade (anel + curva) à esquerda, painel de prioridades à direita com faixa de semáforo. Cards sólidos com linha fina, sem aurora/blur, KPIs sem miniaturas; vidro só nos botões (`GLASSUI=1`).
- `dashboard.js`: `destaque` e `situacao` agora ficam dentro de `.ex-top` (`display:contents` no build padrão, então nada muda no artefato publicado).

## Moderno interativo (vidro nos cards + carregamento ao rolar) — PRÉVIA
- `moderno.css`: cards em vidro suave (blur 22 px, 50% de transparência) sobre fundo colorido; hover sobe 2 px e brilho segue o ponteiro; esqueleto de carregamento (`.mo-sk`).
- `moderno.js`: IntersectionObserver revela cada card do painel ao entrar na tela (esqueleto → conteúdo, escalonado); re-arma após re-renderizações; respeita `prefers-reduced-motion`; garantia de 9 s para nunca ficar preso.

## Opção B — Neon Glass (Dark UI) — PRÉVIA, não publicada
- Camada `design/neon.css` ligada por `NEON=1 python3 tools/build.py` → `dist/inspecoes-ssma.neon*.html`. Não substitui nenhuma opção anterior (padrão, identidade, moderno, glassui seguem geráveis).
- Só visual: tokens (paleta do prompt, tema escuro nos dois modos), fundo único com ondas verde-limão, vidro em 3 níveis, menus, botões em gradiente, formulários, tabelas, status, gráficos, modais, movimento (esqueleto ao rolar, indicador luminoso da barra inferior) e mobile.
- HTML, JS de negócio, dados, permissões e navegação intactos. Reaproveita `moderno.js` (efeitos de carregamento/indicador), que só manipula classes.
- `dashboard.css`: `.ex-top` agora `flex column` com a "Situação geral" primeiro, preservando a ordem original do build padrão.

### Neon Glass — tema claro
- `neon.css` §13: vidro branco translúcido sobre fundo claro (luz verde/ciano e ondas), texto azul profundo, verde mais escuro para texto e gráficos (contraste), botões mantêm o gradiente. Menu lateral, topo e barra inferior permanecem em vidro escuro (âncora da marca).
- Vale com Tema = Claro e com Automático quando o sistema está claro; Escuro e Automático (sistema escuro) mantêm o visual anterior.
