# MVP — critérios

> Revisão de 09/12/2026: auditoria do MVP contra o código, sem mudar nenhuma situação (critérios 3, 8 e 11 com o CI da sprint, 33 testes). Revisão de 07/12/2026: critério 8 com as setas e as estrelas (#41, PR #51, na sprint). Revisão de 16/11/2026 (critério 9 revisto às 15h06, com os alertas do Dependabot ligados; critério 7 medido de novo no ar em 18/11/2026). Mesmos 12 critérios da régua do portfólio (`engenharia/arquitetura/padroes.md`). "Não medido" significa que não há evidência, não que falhe.

**Nível:** Vitrine (N2), 12 critérios se aplicam.
**Resumo:** 11 de 12 aplicáveis atendidos; 1 parcial (5), que depende do responsável (#19).
**Finalizado:** sim — o único parcial depende do responsável, que confere as visitas no painel (#19, `depende-do-responsavel`).

**Hipótese:** acreditamos que montar o pedido a partir de um ou mais pacotes, com a quantidade já preenchida, leva ao menos 1 em cada 20 visitantes a enviar o pedido de orçamento. Saberemos quando o painel do GoatCounter mostrar, em 4 semanas, eventos `facil-admin-para-voce/pedido-orcamento` em 5% ou mais das visitas (#19).

| # | Critério | Como verificar | Situação | Evidência e data |
|---|---|---|---|---|
| 1 | Problema e público claros | Dá para explicar em uma frase | Atende | `PLANO-DE-ACAO.md`, "Ciclo de 16/11/2026", Produto: síndicos e administradoras perdem tempo para cotar serviços de facilities |
| 2 | Hipótese a validar | Aposta escrita, com meta | Atende | Hipótese acima, com meta (1 em 20) e "saberemos quando" (painel do GoatCounter em 4 semanas), 16/11/2026 |
| 3 | Fluxo principal completo | Uma pessoa conclui sem ajuda | Atende | `npx playwright test`, 16/11/2026: 31 testes, 0 falhas (na sprint `developer/sprint-2026-12-10`, o CI do push em `d588ef8`, run [47934519821](https://github.com/douglasabnovato/facil-admin-para-voce/actions/runs/47934519821), 07/12/2026: `33 passed`); o pedido com um ou vários pacotes é enviado pelo navegador com o Formspree simulado (sucesso e falha). No ar, sem enviar dado, 10/11/2026: o `curl` no `action` do formulário dá 405 (o formulário existe) e o preflight responde `Access-Control-Allow-Origin: https://douglasabnovato.github.io`. O envio real e o teste com pessoa de fora seguem na #20 |
| 4 | Escopo enxuto | O que não entra está registrado | Atende | `PLANO-DE-ACAO.md`, "Fora do escopo", ciclo de 16/11/2026 |
| 5 | Medição de uso | A métrica principal é coletada | Parcial | Código pronto: GoatCounter sem cookie, só no site publicado, com o evento `facil-admin-para-voce/pedido-orcamento`, conferido por 2 testes. A conta responde desde 25/12; falta conferir visitas no painel (#19) |
| 6 | Falhas tratadas | Erro, vazio e carregamento têm resposta | Atende | `npx playwright test`, 16/11/2026: testes de erro por campo, falha de envio (500, dados mantidos) e estado de envio, em `tests/fluxo.spec.mjs` |
| 7 | Desempenho aceitável | LCP até 2,5 s no celular | Atende | Lighthouse 12.8.2 móvel no site publicado, 18/11/2026 21h01, com `index.html`, `style.css`, `script.js` e `privacidade.html` publicados iguais aos da `main` `9763a52` (md5), já com o ciclo de 16/11 (PR #35): LCP 1,55 / 1,37 / 1,80 s, mediana 1,55 s; TBT 182 / 29 / 250 ms (mediana 182 ms); CLS 0,000 nas 3; FCP observado de 0,5 a 1,0 s; elemento do LCP `section#hero > div.container > div.hero-content > h1` nas 3 (#36). A série anterior, na `main` `5210470`, deu mediana de 2,20 s (16/11/2026) |
| 8 | Acessibilidade básica | axe e teclado | Atende | `npx playwright test tests/acessibilidade.spec.mjs`, 16/11/2026: 14 testes, 0 falhas (`@axe-core/playwright` 4.14.0, regras WCAG 2.0 a 2.2, níveis A e AA, transições desligadas). Em 1280 px e em 375 px: página inteira, formulário com erros, confirmação de envio e `privacidade.html`, sem violações; contraste de todo o texto medido com os enfeites `::before`/`::after` desligados. Exceções do contraste no axe, cada uma com seletor e limite: os textos sobre degradê do topo e dos cartões azuis (até 7 e 12); a "sobreposição" (`bgOverlap`) no painel simulado `.widget-light-theme` (até 8), que no celular muda entre máquinas. As setas do carrossel e as estrelas das listas, que o axe não mede (`nonBmp`), saíram do axe em 07/12/2026 (#41, PR #51, na sprint: no site no ar, que é a `main` `d49c2ef`, as estrelas ainda usam a cor antiga `#fbbf24`; a #41 fecha quando a sprint entrar na `main`) e têm teste próprio. Os textos dos três primeiros grupos são medidos pelo teste próprio `o texto sem medida do axe tem contraste com todas as cores do fundo`, nas duas larguras, contra cada cor do fundo (exige 4,5:1, ou 3:1 em texto grande). O teste `as setas do carrossel e as estrelas das listas e dos depoimentos têm 3:1 contra o fundo` mede os 20 símbolos (6 setas, 9 linhas de estrelas das listas e 5 dos depoimentos, estas em SVG) nas duas larguras como gráfico (WCAG 1.4.11, 3:1); `npx playwright test tests/acessibilidade.spec.mjs`, 07/12/2026: 16 passaram. Ele achou as estrelas (`#fbbf24`) com 1,67:1; a cor das estrelas das listas e dos depoimentos passou a `#d97706`, com 3,19:1, e a página fica com uma só cor de estrela. Conferido que falha: as setas com `#cccccc` (1,48:1), as estrelas das listas com a cor antiga e as dos depoimentos com a cor antiga. Esse teste achou o selo do topo com 3,1:1, corrigido para 5,6:1. Só em 1280 px: botão de envio com o mouse em cima. Só em 375 px: menu móvel aberto. Teclado: `tests/foco.spec.mjs` confere contorno com contraste de 3:1 em todo Tab, no computador e no celular; `tests/fluxo.spec.mjs` confere que o menu móvel fecha com Esc e devolve o foco. No CI: run [43835233456](https://github.com/douglasabnovato/facil-admin-para-voce/actions/runs/43835233456), job `fluxo` verde; o teste das setas e das estrelas (#41) roda no run [47934519821](https://github.com/douglasabnovato/facil-admin-para-voce/actions/runs/47934519821) (push da sprint, 07/12/2026), verde. O app não tem tema escuro próprio (o CSS não usa `prefers-color-scheme`), então não há teste no escuro |
| 9 | Segurança e conformidade | Riscos decididos | Atende | **26/12/2026, 22h20:** a página de privacidade no ar é a da `main` (`a4ae975`; mesmo resumo do arquivo, conferido com `curl` e `git hash-object`). Ela diz a guarda, até 12 meses, e o contato para privacidade, o próprio formulário, como o responsável decidiu em 25/12 (#33), com teste em `tests/fluxo.spec.mjs`. 0 alertas abertos do Dependabot; `npm audit --omit=dev --package-lock-only`: 0 vulnerabilidades. Antes, Parcial: `npm audit --omit=dev`, 16/11/2026: 0 vulnerabilidades (o site não tem dependência de produção). Alertas do Dependabot ligados pelo responsável em 16/11/2026: `gh api "repos/douglasabnovato/facil-admin-para-voce/dependabot/alerts?state=open&per_page=100" --jq length`, 16/11/2026 12:06: 0 alertas abertos; `npm audit --omit=dev`, 16/11/2026 12:06: 0 vulnerabilidades. O que segurava o Parcial era a página de privacidade (abaixo, #33). Sem segredo no código. Dados pessoais: `privacidade.html` diz quem cuida dos dados, finalidade, destinatário (Formspree, como operador) e como pedir a exclusão. Até 25/12, faltavam nela o prazo de guarda e o canal de contato, decisões do responsável (#33). Conteúdo ilustrativo sinalizado na tela, com teste; a confirmação real segue na #17 |
| 10 | Entrega confiável | CI verde antes de entrar na principal | Atende | `gh api repos/douglasabnovato/facil-admin-para-voce/rules/branches/main`, 16/11/2026: `deletion`, `non_fast_forward`, `pull_request` e `required_status_checks` com `fluxo` e `links`. O Pages (modo legado) publica a `main`, que só recebe o que passou no CI. O `deploy.yml` solto na raiz, que não rodava, saiu em 25/12/2026 (#24) |
| 11 | Testes dos fluxos críticos | Testes automatizados no CI | Atende | 61 testes Playwright (fluxo, foco e axe), sem `skip`: 61 passaram na máquina local, 26/12/2026. Na `main`, 26/12/2026, [run 51924223490](https://github.com/douglasabnovato/facil-admin-para-voce/actions/runs/51924223490) (commit `62b5e17`): 48 passaram. Antes: 31 passaram no `npx playwright test` local, 16/11/2026; no CI, o job `fluxo` do run [43835233456](https://github.com/douglasabnovato/facil-admin-para-voce/actions/runs/43835233456) (commit `275fd1b`, PR #35), 16/11/2026: `31 passed`, sem `skipped`. Na sprint `developer/sprint-2026-12-10`, 33 testes: run [47934519821](https://github.com/douglasabnovato/facil-admin-para-voce/actions/runs/47934519821) (`d588ef8`, 07/12/2026), `33 passed` |
| 12 | Documentação honesta | Qualquer pessoa roda o projeto | Atende | README com comandos conferidos contra o `package.json` (`npm test`, `npm run links`) e a seção "Estado e próximos passos", 16/11/2026 |

## Histórico

- 26/12/2026, 22h30: o critério 9 passa de Parcial a **Atende**: a página de privacidade com a guarda de 12 meses e o contato está no ar. **Resumo:** 10 → 11 de 12. **Finalizado:** segue sim.
- 26/12/2026: a página começa onde o cabeçalho termina em qualquer largura; o link do topo não troca o perfil que a pessoa escolheu; os testes bloqueiam qualquer envio ao Formspree; nada que recebe o foco ou o `#` do endereço fica atrás do cabeçalho; e, no celular, o menu aberto recebe o foco, segura o que está atrás e fecha com um toque fora dele. A contagem não muda.
- 25/12/2026: o responsável decidiu a guarda por 12 meses e o contato de privacidade pelo próprio formulário (#33). O critério 9 passa a Atende quando a página nova chegar à `main`.
- 25/12/2026: segue 10 de 12, com os mesmos parciais (#19 e #33) e 0 alertas do Dependabot. Entraram o cartão do link compartilhado e o README novo, com o texto antigo em [HISTORICO.md](HISTORICO.md). Na branch, 43 testes, 0 falhas, na máquina local. O GitHub Pages não permite cabeçalhos nem cache próprios: limite registrado em [DEPLOY.md](DEPLOY.md).
- 09/12/2026: auditoria do MVP contra o código, sem mudar nenhuma situação (10 de 12). Os critérios 3, 8 e 11 citam o CI da sprint (33 testes, run 47934519821, com o teste das setas e das estrelas da #41); a `main` no ar segue com 31. 0 alertas do Dependabot (`gh api ".../dependabot/alerts?state=open&per_page=100" --jq length`: 0).
- 18/11/2026: segue 10 de 12. O critério 7 foi medido de novo no site publicado, já com o ciclo de 16/11 na `main` (`9763a52`): mediana de 1,55 s (era 2,20 s na `main` `5210470`), #36.
- 16/11/2026, 15h06: segue 10 de 12. O responsável ligou os alertas do Dependabot (antes a API respondia 403; engenharia#33, #32): 0 abertos e audit de produção com 0 vulnerabilidades. O critério 9 segue Parcial só pela página de privacidade, que ainda não tem o prazo de guarda e o contato próprio (#33).
- 10/11/2026: 11 de 12. O critério 9 estava "Atende" só com o `npm audit`, com o Dependabot desligado; a régua de 16/11 o deixa Parcial. O critério 8 estava "Atende" com o Lighthouse e o teste de foco, sem axe no CI. O critério 7 tinha mediana de 2,04 s (10/11/2026).
- 06/11/2026, critério 10 revisto em 10/11/2026: 9 de 12. O 3 estava "Parcial" (envio real e pessoa de fora), o 9 "Parcial" (conteúdo ilustrativo sem confirmação) e o 5 "Não atende".

## Medições de 06/11/2026

Lighthouse 12.8.2 local, móvel, 3 execuções no site publicado (https://douglasabnovato.github.io/facil-admin-para-voce/). O resultado varia entre execuções e com a carga da máquina. Uma execução de antes falhou sem pintar a página (NO_FCP) e foi repetida.

| Versão | LCP nas 3 execuções | Mediana | CLS | Acessibilidade |
|---|---|---|---|---|
| Antes (`main` de 02/11) | 3,00 / 3,06 / 2,73 s | 3,00 s | 0,26 | 100 |
| Depois (`main` de 06/11, PR #26) | 2,13 / 1,98 / 1,89 s | 1,98 s | 0,001 | 100 |

**Correção da leitura de 01/11:** o Tab "sem erro" não via os 5 links do menu móvel fechado, que recebiam foco sem aparecer, nem o contorno âmbar de 2,1:1 no fundo branco. Os dois foram corrigidos neste ciclo, com teste.

## Medições de 01/11/2026

Lighthouse 12.8.2 local, móvel, no site publicado. O resultado varia entre execuções.

| Versão | LCP nas 3 execuções |
|---|---|
| Antes | 4,39 / 4,39 / 4,24 s (mediana 4,39 s) |
| Fontes e ícones sem bloquear a pintura | 4,37 / 4,37 / 4,08 s (mediana 4,37 s) |

**Resultado:** a mudança simples quase não alterou o LCP, que segue acima da meta de 2,5 s. A auditoria deixou de apontar as fontes e os ícones como bloqueio, mas o título principal ainda é pintado tarde.

**CLS:** 0 a 0,26, varia entre execuções. **Acessibilidade:** 100 no Lighthouse. **Teclado:** 25 tabulações sem erro, com nome e foco visível.

## Revisão de 02/11/2026

**Hipótese (proposta, sem validação):** Se a pessoa montar o pedido a partir de um pacote, com a quantidade já preenchida, ao menos 1 em cada 20 visitantes envia o pedido de orçamento.

**Fora do MVP (proposta):** Pagamento online, cadastro de fornecedor nesta página e catálogo com preço fechado.

**Medição:** Lighthouse 12.8.2 local, móvel, 3 execuções no site publicado. LCP 2,93 / 2,77 / 2,91 s (mediana 2,91 s; era 4,37 s), acessibilidade 100. O resultado varia entre execuções, e não houve teste em celular real.

**Critério 5:** segue sem atender, porque nada coleta uso; depende de uma conta de medição do responsável.
