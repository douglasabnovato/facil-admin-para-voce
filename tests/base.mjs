/*
 * base.mjs · test e expect de todos os testes: nenhum envio sai para o Formspree de verdade.
 * O teste que precisa de resposta usa page.route, que tem prioridade sobre este bloqueio.
 */
import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route('https://formspree.io/**', (rota) => rota.abort());
    await use(context);
  },
});
/* fim de base.mjs */
