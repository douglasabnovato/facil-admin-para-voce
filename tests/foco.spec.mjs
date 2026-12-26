import { expect, test } from './base.mjs';

// Lê o elemento focado: contorno, contraste com o fundo ao redor e se está visível.
const lerFoco = () => {
  const el = document.activeElement;
  const cs = getComputedStyle(el);
  const rgb = (texto) => (texto.match(/[\d.]+/g) || []).slice(0, 4).map(Number);
  const luz = ([r, g, b]) => {
    const canal = (c) => {
      const v = c / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
  };
  // O contorno fica fora do elemento: o fundo que conta é o do ancestral.
  let fundo = [255, 255, 255];
  for (let no = el.parentElement; no; no = no.parentElement) {
    const est = getComputedStyle(no);
    const cor = rgb(est.backgroundColor);
    if (cor.length === 4 ? cor[3] > 0.5 : cor.length === 3) {
      fundo = cor.slice(0, 3);
      break;
    }
    const gradiente = est.backgroundImage.match(/rgba?\([^)]+\)/);
    if (gradiente) {
      fundo = rgb(gradiente[0]).slice(0, 3);
      break;
    }
  }
  const contorno = rgb(cs.outlineColor).slice(0, 3);
  const [a, b] = [luz(contorno), luz(fundo)].sort((x, y) => y - x);
  const caixa = el.getBoundingClientRect();
  return {
    nome: `${el.tagName} "${(el.getAttribute('aria-label') || el.textContent || el.id).trim().slice(0, 40)}"`,
    estilo: cs.outlineStyle,
    largura: parseFloat(cs.outlineWidth),
    contraste: (a + 0.05) / (b + 0.05),
    visivel: cs.visibility === 'visible' && caixa.width > 0 && caixa.height > 0,
    corpo: el === document.body,
  };
};

for (const tela of [
  { nome: 'computador', width: 1280, height: 800 },
  { nome: 'celular', width: 375, height: 800 },
]) {
  test(`no ${tela.nome}, todo elemento focado pelo Tab mostra contorno com contraste de 3:1`, async ({ page }) => {
    await page.setViewportSize(tela);
    await page.goto('/');
    const vistos = [];
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab');
      const foco = await page.evaluate(lerFoco);
      if (foco.corpo) break;
      vistos.push(foco.nome);
      expect.soft(foco.estilo, foco.nome).not.toBe('none');
      expect.soft(foco.largura, foco.nome).toBeGreaterThanOrEqual(2);
      expect.soft(foco.contraste, foco.nome).toBeGreaterThanOrEqual(3);
      expect.soft(foco.visivel, foco.nome).toBe(true);
    }
    expect(vistos.length).toBeGreaterThan(15);
  });
}

test('no celular, o menu fechado não recebe foco; aberto, recebe', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  await page.locator('.logo').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('.hamburger-menu')).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page.locator('.hamburger-menu')).toHaveAttribute('aria-expanded', 'true');
  await page.locator('.logo').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#menu-principal a').first()).toBeFocused();
});

const fimDoCabecalho = (page) => page.evaluate(() => document.querySelector('header').getBoundingClientRect().bottom);

test('o endereço com # abre a seção abaixo do cabeçalho, em qualquer largura', async ({ page }) => {
  for (const width of [375, 769, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const id of ['categorias', 'personas', 'como-funciona', 'depoimentos', 'contato']) {
      await page.goto('about:blank');
      await page.goto(`/#${id}`);
      const topo = () => page.locator(`#${id}`).evaluate((e) => e.getBoundingClientRect().top);
      const cabecalho = await fimDoCabecalho(page);
      await expect.poll(topo, { message: `${id} a ${width} px` }).toBeLessThan(cabecalho + 80);
      expect(await topo(), `${id} a ${width} px`).toBeGreaterThanOrEqual(cabecalho);
    }
  }
});

for (const width of [375, 769, 1280]) {
  test(`em ${width} px, voltar com Shift+Tab não deixa o foco atrás do cabeçalho`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.locator('#contact-form .btn-submit').focus();
    const cabecalho = await fimDoCabecalho(page);
    let vistos = 0;
    for (let i = 0; i < 70; i++) {
      await page.keyboard.press('Shift+Tab');
      const foco = await page.evaluate(() => {
        const el = document.activeElement;
        if (el === document.body || el.closest('header, .skip-link')) return null;
        return { nome: el.id || el.getAttribute('aria-label') || el.textContent.trim().slice(0, 40), topo: el.getBoundingClientRect().top };
      });
      if (!foco) break;
      vistos += 1;
      expect.soft(foco.topo, foco.nome).toBeGreaterThanOrEqual(cabecalho);
    }
    expect(vistos).toBeGreaterThan(15);
  });
}

test('no celular, o menu aberto recebe o foco e não deixa alcançar o que está atrás', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  const botao = page.locator('.hamburger-menu');
  const links = page.locator('#menu-principal a');
  await botao.click();
  await expect(links.first()).toBeFocused();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => {
      const el = document.activeElement;
      return el === document.body || Boolean(el.closest('header'));
    }), `Tab ${i + 1}`).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(botao).toBeFocused();
  // Fechado, a página volta a receber o foco.
  await page.keyboard.press('Tab');
  await expect(page.locator('#hero .btn')).toBeFocused();
});

test('se a tela alarga com o menu aberto, a página não fica travada', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  await page.locator('.hamburger-menu').click();
  await page.setViewportSize({ width: 900, height: 420 });
  await expect(page.locator('main')).not.toHaveAttribute('inert');
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
  await page.locator('#hero .btn').click();
  await expect(page.locator('#contato')).toBeInViewport();
});

test('no meio da página, focar um item do cabeçalho não faz a página pular', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.evaluate(() => window.scrollTo({ top: 3000, behavior: 'instant' }));
  await page.locator('#menu-principal a').first().focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#menu-principal a').nth(1)).toBeFocused();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(3000);
});

test('no celular, tocar fora do menu aberto fecha e não aciona o que está atrás', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  const botao = page.locator('.hamburger-menu');
  await botao.click();
  // Dentro do menu, fora dos links: continua aberto.
  await page.locator('#menu-principal').click({ position: { x: 4, y: 4 } });
  await expect(botao).toHaveAttribute('aria-expanded', 'true');
  const alvo = await page.locator('#hero .btn').last().boundingBox();
  const menu = await page.locator('#menu-principal').boundingBox();
  expect(alvo.y, 'o botão de trás está abaixo do menu').toBeGreaterThan(menu.y + menu.height);
  await page.mouse.click(alvo.x + alvo.width / 2, alvo.y + alvo.height / 2);
  await expect(botao).toHaveAttribute('aria-expanded', 'false');
  await expect(botao).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
