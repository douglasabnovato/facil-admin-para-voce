import { expect, test } from './base.mjs';

const FORMSPREE = 'https://formspree.io/**';

const preencher = async (page) => {
  const form = page.locator('#contact-form');
  await form.locator('#name').fill('Ana Souza');
  await form.locator('#phone').fill('32999990000');
  await form.locator('#email').fill('ana@exemplo.com');
  await form.locator('#profile-type').selectOption('condominio');
  await form.locator('#message').fill('Preciso de orçamento de limpeza para 40 unidades.');
  return form;
};

test('a página mostra os ícones sem baixar fonte de ícones', async ({ page }) => {
  const fontes = [];
  page.on('request', (r) => {
    if (/font-awesome|webfonts/.test(r.url())) fontes.push(r.url());
  });
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('svg.icone').first()).toBeAttached();
  expect(fontes).toEqual([]);
});

test('o menu móvel abre e fecha com Esc', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  const botao = page.locator('.hamburger-menu');
  await botao.click();
  await expect(botao).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(botao).toHaveAttribute('aria-expanded', 'false');
  await expect(botao).toBeFocused();
});

test('em 375 px não há rolagem horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  const largura = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(largura).toBeLessThanOrEqual(375);
});

test('o formulário vazio aponta o erro e foca o primeiro campo', async ({ page }) => {
  await page.goto('/');
  await page.locator('#contact-form .btn-submit').click();
  await expect(page.locator('#name-error')).not.toBeEmpty();
  await expect(page.locator('#name')).toBeFocused();
});

test('o envio com sucesso mostra a confirmação', async ({ page }) => {
  await page.route(FORMSPREE, (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.goto('/');
  const form = await preencher(page);
  await form.locator('.btn-submit').click();
  await expect(page.locator('#form-feedback')).toBeVisible();
});

test('a falha no envio mostra a mensagem e mantém os dados', async ({ page }) => {
  await page.route(FORMSPREE, (r) => r.fulfill({ status: 500, json: {} }));
  await page.goto('/');
  const form = await preencher(page);
  await form.locator('.btn-submit').click();
  await expect(page.locator('#form-status')).not.toBeEmpty();
  await expect(page.locator('#name')).toHaveValue('Ana Souza');
});

test('o pedido de orçamento do pacote preenche o formulário', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('.produto-card').filter({ has: page.locator('.js-orcamento') }).first();
  await card.locator('.qty-btn[data-step="1"]').click();
  await card.locator('.js-orcamento').click();
  await expect(page.locator('#message')).toHaveValue(/Quero orçamento de:/);
  await expect(page.locator('#name')).toBeFocused();
});

const literal = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test('o pedido junta vários pacotes, permite remover e vai no envio', async ({ page }) => {
  let enviado = '';
  await page.route(FORMSPREE, (r) => {
    enviado = r.request().postData() || '';
    return r.fulfill({ status: 200, json: { ok: true } });
  });
  await page.goto('/');
  // Usa o último e o segundo pacote, não o primeiro, para não passar por acaso pela ordem
  const cards = page.locator('.produto-card').filter({ has: page.locator('.js-orcamento') });
  const ultimo = cards.last();
  const segundo = cards.nth(1);
  const nomeUltimo = (await ultimo.locator('h3').textContent()).trim();
  const nomeSegundo = (await segundo.locator('h3').textContent()).trim();

  await ultimo.locator('.qty-btn[data-step="1"]').click();
  await ultimo.locator('.qty-btn[data-step="1"]').click();
  await ultimo.locator('.js-orcamento').click();
  await segundo.locator('.js-orcamento').click();

  const lista = page.locator('#pedido-lista li');
  await expect(lista).toHaveCount(2);
  await expect(page.locator('#pedido-total')).toHaveText('2');
  await expect(lista.filter({ hasText: nomeUltimo })).toContainText('quantidade 3');
  await expect(page.locator('#message')).toHaveValue(new RegExp(`${literal(nomeUltimo)}.*${literal(nomeSegundo)}`));

  // Adicionar o mesmo pacote de novo não duplica
  await segundo.locator('.js-orcamento').click();
  await expect(lista).toHaveCount(2);

  await page.getByRole('button', { name: `Remover ${nomeUltimo} do pedido` }).click();
  await expect(lista).toHaveCount(1);
  await expect(page.locator('#message')).not.toHaveValue(new RegExp(literal(nomeUltimo)));
  await expect(page.getByRole('button', { name: `Remover ${nomeSegundo} do pedido` })).toBeFocused();

  const form = page.locator('#contact-form');
  await form.locator('#name').fill('Ana Souza');
  await form.locator('#phone').fill('32999990000');
  await form.locator('#email').fill('ana@exemplo.com');
  await form.locator('.btn-submit').click();
  await expect(page.locator('#form-feedback')).toBeVisible();
  expect(enviado).toContain(nomeSegundo);
  expect(enviado).toContain('itens_pedido');
  await expect(page.locator('#pedido')).toBeHidden();
});

test('o "+" dos destaques põe o serviço no pedido, junto com os pacotes, e vai no envio (#64)', async ({ page }) => {
  // Sem a rolagem animada, que faria os 11 cliques passarem do tempo do teste
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let enviado = '';
  await page.route(FORMSPREE, (r) => {
    enviado = r.request().postData() || '';
    return r.fulfill({ status: 200, json: { ok: true } });
  });
  await page.goto('/');
  const itens = page.locator('.item-compacto');
  const nomes = (await itens.locator('h4').allTextContents()).map((n) => n.trim());
  expect(nomes).toHaveLength(9);
  const lista = page.locator('#pedido-lista li');
  for (const nome of nomes) await page.getByRole('link', { name: `Pedir orçamento de ${nome}`, exact: true }).click();
  await expect(lista.locator('span')).toHaveText(nomes.map((n) => `${n}, quantidade 1`));
  await expect(page.locator('#name')).toBeFocused();
  await expect(page.locator('#profile-type')).toHaveValue('condominio');

  // O mesmo serviço de novo não duplica, e um pacote entra na mesma lista
  await itens.first().locator('.btn-mini-add').click();
  await expect(lista).toHaveCount(9);
  await page.locator('.js-orcamento').first().click();
  await expect(lista).toHaveCount(10);

  await page.getByRole('button', { name: `Remover ${nomes[0]} do pedido` }).click();
  await expect(lista).toHaveCount(9);
  await expect(page.locator('#message')).not.toHaveValue(new RegExp(literal(nomes[0])));
  await expect(page.locator('#message')).toHaveValue(new RegExp(`${literal(nomes[1])}.*${literal(nomes[8])}`));

  await page.locator('#name').fill('Ana Souza');
  await page.locator('#phone').fill('32999990000');
  await page.locator('#email').fill('ana@exemplo.com');
  await page.locator('#contact-form .btn-submit').click();
  await expect(page.locator('#form-feedback')).toBeVisible();
  const campo = enviado.split('name="itens_pedido"')[1].split('------')[0];
  expect(campo).toContain(nomes[1]);
  expect(campo).toContain(nomes[8]);
  expect(campo).not.toContain(nomes[0]);
});

test('o "+" não troca a mensagem nem o perfil que a pessoa escolheu (#64)', async ({ page }) => {
  await page.goto('/');
  await page.locator('#message').fill('Preciso também de vistoria no telhado.');
  const outro = await page.locator('#profile-type option').last().getAttribute('value');
  await page.locator('#profile-type').selectOption(outro);
  await page.locator('.btn-mini-add').first().click();
  await expect(page.locator('#pedido-lista li')).toHaveCount(1);
  await expect(page.locator('#message')).toHaveValue('Preciso também de vistoria no telhado.');
  await expect(page.locator('#profile-type')).toHaveValue(outro);
});

test('sem resposta em 20 segundos, o envio avisa que não confirmou e mantém tudo (#63)', async ({ page }) => {
  let pedidos = 0;
  let responder = false;
  await page.route(FORMSPREE, (r) => {
    pedidos += 1;
    return responder ? r.fulfill({ status: 200, json: { ok: true } }) : undefined;
  });
  await page.clock.install();
  await page.goto('/');
  await page.locator('.btn-mini-add').first().click();
  const form = await preencher(page);
  const botao = form.locator('.btn-submit');
  await botao.click();
  await expect(botao).toBeDisabled();
  await expect.poll(() => pedidos).toBe(1);
  await page.clock.runFor(19000);
  await expect(botao).toBeDisabled();
  await page.clock.runFor(1500);
  await expect(page.locator('#form-status')).toContainText('Não deu para confirmar o envio');
  await expect(page.locator('#form-status')).toContainText('pode ter chegado');
  await expect(botao).toBeEnabled();
  await expect(botao).not.toContainText('Enviando');
  await expect(page.locator('#name')).toHaveValue('Ana Souza');
  await expect(page.locator('#message')).toHaveValue('Preciso de orçamento de limpeza para 40 unidades.');
  await expect(page.locator('#pedido-lista li')).toHaveCount(1);

  // Tentar de novo funciona, e o aviso antigo some
  responder = true;
  await botao.click();
  await expect(page.locator('#form-feedback')).toBeVisible();
  await expect(page.locator('#form-status')).toBeEmpty();
});

test('a mensagem escrita pela pessoa não é apagada ao adicionar pacote', async ({ page }) => {
  await page.goto('/');
  await page.locator('#message').fill('Preciso também de vistoria no telhado.');
  await page.locator('.produto-card .js-orcamento').last().click();
  await expect(page.locator('#pedido-lista li')).toHaveCount(1);
  await expect(page.locator('#message')).toHaveValue('Preciso também de vistoria no telhado.');
});

test('a seção "Como comparar as propostas" lista os 5 pontos', async ({ page }) => {
  await page.goto('/');
  const secao = page.locator('#comparar-propostas');
  await expect(secao.getByRole('heading', { level: 3 })).toHaveText('Como comparar as propostas');
  await expect(secao.locator('.comparar-lista > li')).toHaveCount(5);
  await expect(secao).toContainText('ART');
});

test('preços, selos, avaliações e depoimentos aparecem como ilustrativos', async ({ page }) => {
  await page.goto('/');
  const faixa = page.locator('.faixa-pre-lancamento');
  await expect(faixa).toBeVisible();
  await expect(faixa).toContainText('ilustrativos');
  await expect(faixa).toContainText('depoimentos');
  expect(await page.locator('.aviso-ilustrativo').count()).toBeGreaterThanOrEqual(3);
});

test('o GoatCounter não carrega em localhost nem nos testes', async ({ page }) => {
  const pedidos = [];
  page.on('request', (r) => pedidos.push(r.url()));
  await page.route(FORMSPREE, (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.goto('/');
  const form = await preencher(page);
  await form.locator('.btn-submit').click();
  await expect(page.locator('#form-feedback')).toBeVisible();
  await expect(page.locator('script[data-goatcounter]')).toHaveCount(0);
  expect(pedidos.filter((u) => /goatcounter|gc\.zgo\.at/.test(u))).toEqual([]);
});

test('no site publicado o script do GoatCounter usa o código do portfólio', async ({ page }) => {
  // Simula o navegador de um visitante: sem a marca de automação e fora de localhost.
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await page.route('https://douglasabnovato.github.io/facil-admin-para-voce/**', async (r) => {
    const caminho = new URL(r.request().url()).pathname.replace('/facil-admin-para-voce', '') || '/';
    const local = await page.request.get(caminho === '/' ? '/index.html' : caminho);
    await r.fulfill({ response: local });
  });
  await page.route('https://gc.zgo.at/**', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.goto('https://douglasabnovato.github.io/facil-admin-para-voce/');
  await expect(page.locator('script[data-goatcounter]')).toHaveAttribute(
    'data-goatcounter',
    'https://douglasabnovato.goatcounter.com/count',
  );
});

test('o envio com sucesso conta um pedido-orcamento, e a falha não conta', async ({ page }) => {
  let status = 500;
  await page.route(FORMSPREE, (r) => r.fulfill({ status, json: {} }));
  await page.goto('/');
  await page.evaluate(() => {
    window.eventos = [];
    window.goatcounter = { count: (evento) => window.eventos.push(evento) };
  });
  const form = await preencher(page);
  await form.locator('.btn-submit').click();
  await expect(page.locator('#form-status')).not.toBeEmpty();
  expect(await page.evaluate(() => window.eventos)).toEqual([]);
  status = 200;
  await form.locator('.btn-submit').click();
  await expect(page.locator('#form-feedback')).toBeVisible();
  const eventos = await page.evaluate(() => window.eventos);
  expect(eventos).toHaveLength(1);
  expect(eventos[0]).toMatchObject({ path: 'facil-admin-para-voce/pedido-orcamento', event: true });
  expect(JSON.stringify(eventos)).not.toContain('ana@exemplo.com');
});

test('o formulário leva à página de privacidade, que explica o uso dos dados', async ({ page }) => {
  await page.goto('/');
  await page.locator('#contact-form .form-privacy a').click();
  await expect(page).toHaveURL(/privacidade\.html$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacidade no pedido de orçamento');
  for (const id of ['controlador', 'dados', 'finalidade', 'destinatario', 'guarda', 'medicao', 'direitos']) {
    await expect(page.locator(`#${id}`)).toBeVisible();
  }
  await expect(page.locator('#destinatario + p')).toContainText('Formspree');
  // O script.js carrega o contador em toda visita: enquanto carregar, a página tem de dizer.
  await expect(page.locator('#destinatario ~ p').nth(1)).toContainText(/GoatCounter.*IP/s);
  await expect(page.locator('#medicao + p')).toContainText('carrega o contador');
  // Prazo e contato decididos pelo responsável em 25/12/2026 (#33).
  await expect(page.locator('#guarda + p')).toContainText('até 12 meses');
  await expect(page.locator('#controlador + p')).toContainText('formulário');
  await expect(page.locator('main')).not.toContainText('em definição');
  await expect(page.locator('#direitos + p')).toContainText('excluir meus dados');
  await page.locator('#direitos + p').getByRole('link', { name: 'formulário', exact: true }).click();
  await expect(page.locator('#contact-form')).toBeVisible();
});

for (const largura of [1280, 375]) {
  test(`em ${largura} px, quem lê a página de privacidade volta ao formulário com o texto que digitou`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 800 });
    await page.goto('/');
    await preencher(page);
    await page.locator('#contact-form .form-privacy a').click();
    // No começo e no fim da página, que é longa no celular.
    const voltar = page.getByRole('link', { name: 'Voltar para o formulário' });
    await expect(voltar).toHaveCount(2);
    await voltar.last().click();
    await expect(page.locator('#name')).toHaveValue('Ana Souza');
    await expect(page.locator('#profile-type')).toHaveValue('condominio');
    await expect(page.locator('#message')).toHaveValue(/limpeza para 40 unidades/);
    await expect(page.locator('#contact-form')).toBeInViewport();
  });

  test(`em ${largura} px, quem abriu a página de privacidade direto chega ao formulário pelo link`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 800 });
    await page.goto('/privacidade.html');
    await page.locator('.privacidade-voltar').first().click();
    await expect(page).toHaveURL(/\/index\.html#contato$/);
    await expect(page.locator('#contact-form')).toBeInViewport();
  });
}

test('a lista de pacotes volta com a pessoa, segue editável e vai no envio', async ({ page }) => {
  let enviado = '';
  await page.route(FORMSPREE, (r) => {
    enviado = r.request().postData() ?? '';
    return r.fulfill({ status: 200, json: { ok: true } });
  });
  await page.goto('/');
  await page.locator('.js-orcamento').nth(0).click();
  await page.locator('.js-orcamento').nth(1).click();
  await page.locator('#name').fill('Ana Souza');
  await page.locator('#phone').fill('32999990000');
  await page.locator('#email').fill('ana@exemplo.com');
  const mensagem = await page.locator('#message').inputValue();
  await page.locator('#contact-form .form-privacy a').click();
  await page.getByRole('link', { name: 'Voltar para o formulário' }).first().click();

  const lista = page.locator('#pedido-lista li');
  await expect(lista).toHaveCount(2);
  await expect(page.locator('#pedido-total')).toHaveText('2');
  await expect(page.locator('#message')).toHaveValue(mensagem);

  // A mensagem automática continua acompanhando a lista.
  const primeiro = (await lista.nth(0).locator('span').textContent()).split(' — ')[0];
  await lista.nth(0).getByRole('button').click();
  await expect(lista).toHaveCount(1);
  await expect(page.locator('#message')).not.toHaveValue(new RegExp(primeiro));

  await page.locator('#contact-form .btn-submit').click();
  await expect(page.locator('#form-feedback')).toBeVisible();
  const guardados = await page.evaluate(() => history.state.pedido.length);
  expect(enviado).toContain('itens_pedido');
  expect(enviado).toContain('quantidade 1');
  // Depois do envio não sobra pedido guardado.
  expect(guardados).toBe(0);
});

test('a mensagem que a pessoa escreveu não muda quando a lista volta', async ({ page }) => {
  await page.goto('/');
  await page.locator('.js-orcamento').first().click();
  await page.locator('#message').fill('Preciso para março, com visita antes.');
  await page.locator('#contact-form .form-privacy a').click();
  await page.getByRole('link', { name: 'Voltar para o formulário' }).first().click();
  await expect(page.locator('#pedido-lista li')).toHaveCount(1);
  await expect(page.locator('#message')).toHaveValue('Preciso para março, com visita antes.');
});

test('o link compartilhado mostra um cartão com a imagem no tamanho declarado', async ({ page }) => {
  await page.goto('/');
  const meta = (p) => page.locator(`meta[property="og:${p}"]`).getAttribute('content');
  const site = 'https://douglasabnovato.github.io/facil-admin-para-voce/';
  expect(await meta('url')).toBe(site);
  expect(await meta('title')).toContain('FacilAdmin Para Você');
  expect(await meta('description')).toContain('pré-lançamento');
  const imagem = await meta('image');
  expect(imagem.startsWith(site)).toBe(true);
  const caminho = '/' + imagem.slice(site.length);
  const resposta = await page.request.get(caminho);
  expect(resposta.headers()['content-type']).toBe('image/jpeg');
  expect((await resposta.body()).length).toBeLessThan(300_000);
  const tamanho = await page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    return [String(img.naturalWidth), String(img.naturalHeight)];
  }, caminho);
  expect(tamanho).toEqual([await meta('image:width'), await meta('image:height')]);
});

test('nenhum link leva a lugar nenhum, nenhum ícone fica vazio e a aba tem ícone', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[href="#"]')).toHaveCount(0);
  // Ícone da fonte retirada vira quadrado vazio; e todo <use> tem de achar o desenho.
  await expect(page.locator('i[class*="fa-"]')).toHaveCount(0);
  const semDesenho = await page.evaluate(() => [...document.querySelectorAll('svg.icone use')]
    .map((u) => u.getAttribute('href')).filter((h) => !document.querySelector(h)));
  expect(semDesenho).toEqual([]);
  for (const href of await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((l) => l.map((e) => e.href))) {
    expect((await page.request.get(href)).status(), href).toBe(200);
  }
});

test('a página não promete o que ainda não existe', async ({ page }) => {
  await page.goto('/');
  const texto = (await page.locator('body').textContent()).replace(/\s+/g, ' ');
  for (const promessa of [/homologad/i, /plataforma oficial/i, /certificado pelo/i, /atendimento imediato/i, /em instantes/i]) {
    expect(texto).not.toMatch(promessa);
  }
  // Prazo só aparece como objetivo ou meta.
  for (const m of texto.matchAll(/.{0,40}até 24 ?h/g)) expect(m[0]).toMatch(/Objetivo|Meta/);
});

test('o topo tem um público, uma ação principal e espaço entre o título e o parágrafo (#60)', async ({ page }) => {
  for (const width of [1280, 1201, 768, 375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const titulo = await page.locator('#hero h1').boundingBox();
    const texto = await page.locator('#hero h1 + p').boundingBox();
    expect(texto.y - (titulo.y + titulo.height), `${width} px`).toBeGreaterThanOrEqual(16);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await expect(page.locator('#hero .btn')).toHaveText(['Pedir orçamento']);
  await expect(page.locator('.faixa-pre-lancamento')).toContainText('ilustrativos');
  await page.setViewportSize({ width: 1201, height: 800 });
  const faixa = await page.locator('.faixa-pre-lancamento').boundingBox();
  expect(faixa.height, 'aviso em uma linha a 1201 px').toBeLessThan(45);

  const perfil = page.locator('#profile-type');
  await page.getByRole('link', { name: 'É fornecedor? Cadastre a sua empresa' }).click();
  await expect(perfil).toHaveValue('fornecedor');
  await page.locator('#hero .btn').click();
  await expect(perfil).toHaveValue('condominio');
});

test('o botão principal do topo se destaca do fundo e cada botão dos destaques diz o serviço', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#hero .btn-primary')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  const nomes = await page.locator('.btn-mini-add').evaluateAll((b) => b.map((e) => e.getAttribute('aria-label')));
  expect(new Set(nomes).size).toBe(nomes.length);
  expect(nomes.every((n) => /^Pedir orçamento de .+/.test(n))).toBe(true);
});

test.describe('no toque', () => {
  test.use({ viewport: { width: 375, height: 800 }, hasTouch: true, isMobile: true });
  test('o primeiro toque em Enviar conta mesmo com o último campo inválido', async ({ page }) => {
    await page.goto('/');
    const form = await preencher(page);
    await form.locator('[name="message"]').fill('oi');
    await page.evaluate(() => {
      window.envios = 0;
      window.ordem = [];
      document.querySelector('form').addEventListener('submit', () => { window.envios += 1; }, true);
      for (const tipo of ['pointerup', 'blur', 'click']) document.addEventListener(tipo, () => window.ordem.push(tipo), true);
    });
    const botao = form.locator('.btn-submit');
    await botao.evaluate((b) => b.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const caixa = await botao.boundingBox();
    await page.touchscreen.tap(caixa.x + caixa.width / 2, caixa.y + 5);
    await expect.poll(() => page.evaluate(() => window.envios), { message: 'envios' }).toBe(1);
    // No toque, o campo perde o foco depois que o dedo já saiu
    const ordem = await page.evaluate(() => window.ordem);
    expect(ordem.indexOf('pointerup')).toBeLessThan(ordem.indexOf('blur'));
    await expect(form.locator('[name="message"]')).toHaveAttribute('aria-invalid', 'true');
  });
});

for (const width of [375, 1366]) {
  test(`em ${width} px, o primeiro clique em Enviar conta mesmo com o último campo inválido`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const form = await preencher(page);
    await form.locator('[name="message"]').fill('oi');
    await page.evaluate(() => {
      window.envios = 0;
      document.querySelector('form').addEventListener('submit', () => { window.envios += 1; }, true);
    });
    const botao = form.locator('.btn-submit');
    await botao.evaluate((b) => b.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const caixa = await botao.boundingBox();
    // Aperta perto do topo do botão: é onde ele escapava do dedo quando o erro aparecia
    await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + 5);
    await page.mouse.down();
    await page.mouse.up();
    expect(await page.evaluate(() => window.envios)).toBe(1);
    await expect(form.locator('[name="message"]')).toHaveAttribute('aria-invalid', 'true');
  });
}

test('sem resposta simulada, o envio é bloqueado e não chega ao Formspree', async ({ page }) => {
  const falhas = [];
  page.on('requestfailed', (r) => falhas.push(r.url()));
  await page.goto('/');
  const form = await preencher(page);
  await form.locator('.btn-submit').click();
  await expect(page.locator('#form-status')).not.toBeEmpty();
  expect(falhas.filter((u) => u.startsWith('https://formspree.io/'))).toHaveLength(1);
});

test('a página começa onde o cabeçalho termina, e o cabeçalho acompanha a rolagem', async ({ page }) => {
  for (const width of [320, 375, 768, 769, 992, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const cabecalho = await page.locator('header').boundingBox();
    const faixa = await page.locator('.faixa-pre-lancamento').boundingBox();
    expect(Math.abs(faixa.y - (cabecalho.y + cabecalho.height)), `${width} px`).toBeLessThan(1);
    await page.evaluate(() => window.scrollTo({ top: 3000, behavior: 'instant' }));
    expect((await page.locator('header').boundingBox()).y, `${width} px, depois de rolar`).toBe(0);
  }
});

test('no celular, abrir o menu no meio da página não perde o lugar nem o cabeçalho', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  await page.evaluate(() => window.scrollTo({ top: 3000, behavior: 'instant' }));
  const antes = await page.evaluate(() => window.scrollY);
  await page.locator('.hamburger-menu').click();
  await expect(page.locator('.hamburger-menu')).toHaveAttribute('aria-expanded', 'true');
  expect((await page.locator('header').boundingBox()).y).toBe(0);
  await expect(page.locator('#menu-principal a').first()).toBeInViewport();
  await page.mouse.move(180, 700);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.scrollY)).toBe(antes);
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => window.scrollY)).toBe(antes);
});

test('o link do topo não troca o perfil que a pessoa escolheu, nem depois de ler a privacidade', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const perfil = page.locator('#profile-type');
  const doTopo = page.locator('#menu-principal .btn');
  // Sem escolha da pessoa, o link marca o perfil.
  await doTopo.click();
  await expect(perfil).toHaveValue('condominio');
  // Com escolha, vale a dela.
  await perfil.selectOption('fornecedor');
  await doTopo.click();
  await expect(perfil).toHaveValue('fornecedor');
  await page.locator('#contact-form .form-privacy a').click();
  await page.getByRole('link', { name: 'Voltar para o formulário' }).first().click();
  await expect(perfil).toHaveValue('fornecedor');
  await doTopo.click();
  await expect(perfil).toHaveValue('fornecedor');
});

test('depois do envio, o perfil volta a acompanhar o link', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.route(FORMSPREE, (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.goto('/');
  const form = await preencher(page);
  await form.locator('#profile-type').selectOption('fornecedor');
  await form.locator('.btn-submit').click();
  await page.locator('#feedback-ok').click();
  await page.getByRole('link', { name: 'É fornecedor? Cadastre a sua empresa' }).click();
  await expect(page.locator('#profile-type')).toHaveValue('fornecedor');
  await page.locator('#hero .btn').click();
  await expect(page.locator('#profile-type')).toHaveValue('condominio');
});
