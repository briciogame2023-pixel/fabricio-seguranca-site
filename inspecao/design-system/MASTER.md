# Design system · Inspeções SSMA (mobile-first)

Fonte da verdade do visual do app. Gerado com a skill ui-ux-pro-max e adaptado à paleta da empresa.
Arquivos: `tokens.css` (variáveis) · `styleguide.html` (guia navegável, arquivo único, abre no celular ou computador).

## Direção
- **Produto:** inspeção de segurança em campo (checklist, não conformidades, ações, painel de metas).
- **Estilo:** plano e acessível (Flat + Accessible), sem vidro, brilho ou gradiente decorativo.
- **Caráter:** exato, calmo, direto. Cor só onde significa algo.
- **Campo primeiro:** uma mão, luz forte, luva. Alvos de 48 px, ação principal ao alcance do polegar.

## Tokens
- **Cores:** primitivos da marca (`--p-*`) e semânticos (`--bg --surface --text --brand --action --ok --nc --warn --info --na`). Componentes usam só semânticos. Tema escuro tem valores próprios.
- **Espaço:** 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48. Margem de tela 16 (24 em tablet).
- **Raio:** controle 8 · cartão 12 · folha inferior 20.
- **Toque:** 48 px mínimo, 8 px entre alvos.
- **Tipo:** Inter 400/500/600; base 16; escala 12 · 14 · 16 · 18 · 22 · 28 · 40; números com `tabular-nums`.
- **Ícones:** um conjunto de traço, 24 px (20 em chips), traço 1,75, sem emoji.
- **Movimento:** 120 / 200 / 300 ms; só cor, opacidade e transform; zerado com `prefers-reduced-motion`.

## Componentes
Botões (primário verde, secundário, perigo, ghost, carregando, desativado, ícone) · chips de status (ícone + texto) · item de checklist (Conforme / NC / N/A + observação + foto) · campos com rótulo, dica e erro · barra do app · navegação inferior (4 itens, máx. 5) · cartão e linha de lista · progresso · KPI com gráfico de meta (bullet) e tabela alternativa · folha inferior · aviso (toast) · estado vazio, carregando e offline · botão fixo de avançar.

## Regras
1. Status nunca só por cor: ícone + palavra.
2. Contraste de texto ≥ 4,5:1 e de bordas de controle ≥ 3:1, conferido nos dois temas.
3. Uma ação primária por tela. Ações destrutivas pedem confirmação.
4. Rótulo sempre visível; erro junto ao campo; rascunho salvo a cada resposta.
5. Respeitar área segura (topo e base); conteúdo não pode ficar atrás de barra fixa.
6. Sem gesto sem alternativa em botão. Foco visível. Ordem de leitura = ordem visual.
7. Evitar: emoji como ícone, placeholder como rótulo, alvo < 48 px, animar largura/altura.

## Verificação feita
375 px e 820 px, claro e escuro: sem rolagem horizontal, nenhum alvo menor que 48 px, todo botão de ícone com nome acessível, 26 pares de contraste aprovados.

## Próximos passos sugeridos
Aplicar os tokens ao app existente (a camada `identidade.css` já usa a mesma paleta), começando pelo item de checklist e pela navegação inferior.
