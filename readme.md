# FacilAdmin Para Você

Página para o condomínio escolher serviços e pedir orçamento de tudo num envio só. O fornecedor usa o mesmo formulário para cadastrar a empresa.

**No ar:** [douglasabnovato.github.io/facil-admin-para-voce](https://douglasabnovato.github.io/facil-admin-para-voce/)

![Início no computador: o menu, a faixa que avisa que os números são ilustrativos, o título, o botão Pedir orçamento e o link para o fornecedor cadastrar a empresa](.github/capturas/inicio-computador-2026-12-26.jpg)

<img src=".github/capturas/inicio-celular-2026-12-26.jpg" width="300" alt="Início no celular, a 375 px: a faixa de pré-lançamento, o título, o botão e o link do fornecedor"> <img src=".github/capturas/cotacao-celular-2026-12-26.jpg" width="300" alt="Formulário de cotação no celular, com o título e os campos nome e WhatsApp vazios">

*Telas do site no ar em 26/12/2026. Nenhum formulário foi enviado.*

> **Pré-lançamento.** Preços, selos, avaliações, depoimentos e números da página são exemplos, e a página avisa isso no topo e nas seções de ofertas, pacotes, destaques e depoimentos. O que fica e o que sai está na [#17](https://github.com/douglasabnovato/facil-admin-para-voce/issues/17).

## O que dá para fazer

- Escolher um ou mais pacotes e ajustar as quantidades.
- Enviar tudo num pedido só, pelo Formspree.
- Voltar da página de privacidade sem perder o que já escreveu.
- Usar só com o teclado ou com leitor de tela.

## Como rodar

Precisa do Node 22.12 ou mais novo. O site é HTML, CSS e JavaScript puros, sem build.

```bash
npm ci
```

```bash
npx --no-install http-server . -p 4173 -a 127.0.0.1   # http://127.0.0.1:4173
```

Esse comando ocupa a janela. Para os próximos, abra outra.

```bash
npm run links                     # confere os arquivos citados nas páginas
npx playwright install chromium   # só na primeira vez; baixa o navegador
```

```bash
PORT=4300 npm test                # 61 testes no navegador (Playwright), com axe
```

Cuidado: um envio feito na página local chega de verdade ao Formspree. Os testes simulam o envio, e o `tests/base.mjs` bloqueia o Formspree em todos eles.

## Publicação

O GitHub Pages publica a `main`, que só recebe PR com os jobs `fluxo` e `links` verdes. O Pages não deixa configurar cache nem cabeçalhos de segurança. Passo a passo em [docs/DEPLOY.md](docs/DEPLOY.md).

## Estado em 25/12/2026

Vitrine (N2): 10 de 12 critérios atendidos. Os 2 parciais:

- **Medição de uso:** a conta do GoatCounter ([#19](https://github.com/douglasabnovato/facil-admin-para-voce/issues/19)).
- **Privacidade:** guarda de 12 meses e contato pelo formulário, já decididos, à espera da publicação ([#33](https://github.com/douglasabnovato/facil-admin-para-voce/issues/33)).

0 alertas do Dependabot em 25/12/2026.

## Documentos

| Documento | Conteúdo |
|---|---|
| [MVP.md](docs/MVP.md) | Critérios, provas e medições |
| [ARQUITETURA.md](docs/ARQUITETURA.md) | Como o site está organizado e o formato do pedido |
| [DEPLOY.md](docs/DEPLOY.md) | Publicação no GitHub Pages |
| [privacidade.html](privacidade.html) | Como os dados do pedido são tratados |
| [HISTORICO.md](docs/HISTORICO.md) | Entregas e textos antigos do README |
| [ANALISE.md](docs/ANALISE.md), [AVALIACAO.md](docs/AVALIACAO.md), [PLANO-ESTRATEGICO.md](docs/PLANO-ESTRATEGICO.md), [PLANO-DE-ACAO.md](docs/PLANO-DE-ACAO.md) e [claudeia/](docs/claudeia/) | Registros históricos |

## Licença
[MIT](LICENSE), para o código. A fonte Poppins usa a [OFL](fonts/OFL.txt), e os ícones são do Font Awesome Free (CC BY 4.0).

Desenvolvido por LearnTECH & FacilAdmin, 2026.

*feito por LearnTECH*
