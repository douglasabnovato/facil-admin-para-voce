/*
 * script.js · FacilAdmin Para Você: menu móvel, rolagem com compensação do cabeçalho,
 * quantidade e métrica dos pacotes montando um pedido com vários itens, listas de destaque
 * navegáveis e formulário com validação por campo enviado ao Formspree.
 */
/*
 * Medição com GoatCounter (decisão D5 de 10/11/2026): sem cookie e sem dado pessoal.
 * Só no site publicado; fica fora em localhost e em navegador automatizado (testes).
 */
const GOATCOUNTER_URL = "https://douglasabnovato.goatcounter.com/count";
const deveMedir = () =>
  !navigator.webdriver && !["localhost", "127.0.0.1", "[::1]", ""].includes(location.hostname);

if (deveMedir()) {
  const gc = document.createElement("script");
  gc.async = true;
  gc.src = "https://gc.zgo.at/count.js";
  gc.dataset.goatcounter = GOATCOUNTER_URL;
  document.head.appendChild(gc);
}

/* Registra um evento só com o projeto e o nome, porque vários sites usam a mesma conta (a visita já traz o projeto no caminho); nada do que foi digitado vai junto. */
const registrarEvento = (nome) => {
  const path = `facil-admin-para-voce/${nome}`;
  if (window.goatcounter && window.goatcounter.count) {
    window.goatcounter.count({ path, title: path, event: true });
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector("header");
  const hamburger = document.querySelector(".hamburger-menu");
  const navMenu = document.querySelector(".nav-menu");
  const form = document.getElementById("contact-form");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* A altura do cabeçalho vai para o CSS (scroll-margin-top), para nada parar atrás dele. */
  new ResizeObserver(() => {
    document.documentElement.style.setProperty("--altura-cabecalho", `${header.offsetHeight}px`);
  }).observe(header);

  /* Abre ou fecha o menu móvel e sincroniza aria-expanded. Aberto, o foco entra nele, e o que está atrás fica inerte. */
  const behindMenu = document.querySelectorAll(".skip-link, main, footer");
  const setMenu = (open) => {
    navMenu.classList.toggle("active", open);
    hamburger.setAttribute("aria-expanded", String(open));
    hamburger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    document.documentElement.style.overflow = open ? "hidden" : "";
    behindMenu.forEach((element) => { element.inert = open; });
    if (open) navMenu.querySelector("a").focus({ preventScroll: true });
  };

  hamburger.addEventListener("click", () => setMenu(!navMenu.classList.contains("active")));
  /* Se a tela alarga com o menu aberto (celular deitado), o botão some: fecha para não travar a página. */
  window.matchMedia("(max-width: 768px)").addEventListener("change", () => setMenu(false));
  /* Tocar fora do menu aberto também o fecha. O cursor de botão no html (style.css) faz o iPhone mandar esse toque. */
  document.addEventListener("click", (event) => {
    if (navMenu.classList.contains("active") && !event.target.closest(".nav-menu, .hamburger-menu")) {
      setMenu(false);
      hamburger.focus({ preventScroll: true });
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navMenu.classList.contains("active")) {
      setMenu(false);
      hamburger.focus();
    }
  });

  /* Rola até a seção descontando o cabeçalho fixo e move o foco para ela. */
  const scrollToSection = (target) => {
    window.scrollTo({ top: target.offsetTop - header.offsetHeight, behavior: reduceMotion ? "auto" : "smooth" });
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  };

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const targetId = anchor.getAttribute("href");
      if (targetId === "#" || anchor.matches(".js-orcamento, .btn-mini-add")) return;
      const target = document.querySelector(targetId);
      if (!target) return;
      event.preventDefault();
      setMenu(false);
      scrollToSection(target);
    });
  });

  /* Pedido com vários pacotes e serviços: cada item entra uma vez; adicionar de novo atualiza métrica e quantidade. */
  const order = new Map();
  const orderBox = document.getElementById("pedido");
  const orderList = document.getElementById("pedido-lista");
  const orderTotal = document.getElementById("pedido-total");
  const orderField = document.getElementById("itens-pedido");
  let autoMessage = "";

  const orderText = (lines) => (lines.length ? `Quero orçamento de: ${lines.join("; ")}.` : "");
  const describe = (product, { metric, quantity }) => `${product}${metric ? ` — ${metric}` : ""}, quantidade ${quantity}`;

  /* Redesenha a lista e, se a pessoa não escreveu a própria mensagem, refaz o texto do pedido. */
  const renderOrder = () => {
    const lines = [...order].map(([product, item]) => describe(product, item));
    orderList.replaceChildren(...[...order.keys()].map((product, index) => {
      const li = document.createElement("li");
      const text = document.createElement("span");
      text.textContent = lines[index];
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "pedido-remover";
      remove.textContent = "Remover";
      remove.setAttribute("aria-label", `Remover ${product} do pedido`);
      remove.addEventListener("click", () => {
        order.delete(product);
        renderOrder();
        const next = orderList.querySelector(".pedido-remover");
        (next || form.elements.message).focus();
      });
      li.append(text, remove);
      return li;
    }));
    orderBox.hidden = order.size === 0;
    orderTotal.textContent = String(order.size);
    orderField.value = lines.join("; ");
    const message = form.elements.message;
    if (message.value === "" || message.value === autoMessage) {
      autoMessage = orderText(lines);
      message.value = autoMessage;
    }
    /* Guarda a lista só nesta entrada do histórico da aba: quem lê a privacidade e volta a reencontra (#33). */
    history.replaceState({ ...history.state, pedido: [...order] }, "");
  };

  const addToOrder = (product, metric, quantity) => {
    order.set(product, { metric, quantity });
    renderOrder();
  };

  /* Depois da volta, o navegador já devolveu os campos; aqui volta a lista. A mensagem da pessoa não muda. */
  window.addEventListener("pageshow", () => {
    const saved = history.state?.pedido;
    if (order.size > 0 || !Array.isArray(saved) || saved.length === 0) return;
    saved.forEach(([product, item]) => order.set(product, item));
    autoMessage = orderText(saved.map(([product, item]) => describe(product, item)));
    renderOrder();
  });

  const clearOrder = () => {
    order.clear();
    autoMessage = "";
    renderOrder();
  };

  document.querySelectorAll(".produto-card").forEach((card) => {
    const value = card.querySelector(".qty-value");
    let quantity = 1;
    card.querySelectorAll(".qty-btn").forEach((button) => {
      button.addEventListener("click", () => {
        quantity = Math.min(99, Math.max(1, quantity + Number(button.dataset.step)));
        value.textContent = String(quantity);
      });
    });
    const link = card.querySelector(".js-orcamento");
    if (!link) return;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const product = card.querySelector("h3").textContent.trim();
      const select = card.querySelector(".select-metrica");
      const metric = select ? select.options[select.selectedIndex].text : "";
      addToOrder(product, metric, quantity);
      form.elements.profile_type.value = "condominio";
      scrollToSection(document.getElementById("contato"));
      form.elements.name.focus({ preventScroll: true });
    });
  });

  /* O "+" das listas de destaque põe o serviço no pedido, com quantidade 1 (#64). O perfil já escolhido não muda. */
  document.querySelectorAll(".item-compacto").forEach((item) => {
    const link = item.querySelector(".btn-mini-add");
    if (!link) return;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      addToOrder(item.querySelector("h4").textContent.trim(), "", 1);
      if (!form.elements.profile_type.value) form.elements.profile_type.value = "condominio";
      scrollToSection(document.getElementById("contato"));
      form.elements.name.focus({ preventScroll: true });
    });
  });

  /* Quem clica num botão de um público chega ao formulário com o perfil já marcado (#60).
     Se a pessoa já escolheu no próprio campo, vale a escolha dela. A marca fica no histórico da aba,
     como a lista do pedido, para valer também na volta da página de privacidade. */
  const profile = form.elements.profile_type;
  const setProfileChosen = (perfilEscolhido) => history.replaceState({ ...history.state, perfilEscolhido }, "");
  profile.addEventListener("change", () => setProfileChosen(true));
  document.querySelectorAll("a[data-perfil]").forEach((link) => {
    link.addEventListener("click", () => {
      if (profile.value && history.state?.perfilEscolhido) return;
      profile.value = link.dataset.perfil;
    });
  });

  document.querySelectorAll(".coluna-destaque-card").forEach((column) => {
    const list = column.querySelector(".lista-itens-compactos");
    const [previous, next] = column.querySelectorAll(".carrossel-setas button");
    if (!list || !previous || !next) return;
    list.setAttribute("aria-live", "polite");
    next.addEventListener("click", () => list.appendChild(list.firstElementChild));
    previous.addEventListener("click", () => list.prepend(list.lastElementChild));
  });

  const feedback = document.getElementById("form-feedback");
  const status = document.getElementById("form-status");
  const submitButton = form.querySelector(".btn-submit");
  const rules = {
    name: (value) => (value.length >= 3 ? "" : "Informe seu nome ou o nome da empresa."),
    phone: (value) => (value.replace(/\D/g, "").length >= 10 ? "" : "Informe o telefone com DDD."),
    email: (value) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "Informe um e-mail válido, como nome@empresa.com.br."),
    profile_type: (value) => (value ? "" : "Selecione o seu perfil."),
    message: (value) => (value.length >= 10 ? "" : "Descreva sua necessidade em poucas palavras."),
  };
  const errorId = (name) => `${name === "profile_type" ? "profile-type" : name}-error`;

  /* Valida um campo, mostra a mensagem ao lado e devolve se está ok. */
  const validateField = (name) => {
    const field = form.elements[name];
    const message = rules[name](field.value.trim());
    document.getElementById(errorId(name)).textContent = message;
    field.setAttribute("aria-invalid", String(Boolean(message)));
    return !message;
  };

  /* Ao apertar "Enviar", a mensagem de erro do campo que perde o foco empurraria o botão, e o clique se perderia.
     Nesse momento a validação fica para o envio, que confere todos os campos. */
  let pressingSubmit = false;
  let releaseTimer;
  submitButton.addEventListener("pointerdown", () => { clearTimeout(releaseTimer); pressingSubmit = true; });
  submitButton.addEventListener("click", () => { pressingSubmit = false; });
  /* No toque, o campo perde o foco só depois que o dedo sai: a folga cobre esse intervalo e quem solta fora do botão. */
  ["pointerup", "pointercancel"].forEach((type) => window.addEventListener(type, () => {
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(() => { pressingSubmit = false; }, 500);
  }));

  Object.keys(rules).forEach((name) => {
    form.elements[name].addEventListener("blur", () => {
      if (!pressingSubmit) validateField(name);
    });
  });

  /* Sem resposta neste prazo, o envio para de esperar e devolve o botão (#63). */
  const PRAZO_DO_ENVIO = 20000;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.textContent = "";
    const invalid = Object.keys(rules).filter((name) => !validateField(name));
    if (invalid.length > 0) {
      form.elements[invalid[0]].focus();
      return;
    }

    const originalText = submitButton.innerHTML;
    submitButton.disabled = true;
    submitButton.innerHTML = '<svg class="icone fa-spin" aria-hidden="true" focusable="false"><use href="#i-spinner"/></svg> Enviando solicitação...';

    const controle = new AbortController();
    const prazo = setTimeout(() => controle.abort(), PRAZO_DO_ENVIO);
    try {
      const response = await fetch(form.action, {
        signal: controle.signal,
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      form.reset();
      setProfileChosen(false);
      clearOrder();
      registrarEvento("pedido-orcamento");
      form.hidden = true;
      feedback.hidden = false;
      feedback.focus();
    } catch (error) {
      status.textContent = controle.signal.aborted
        ? "Não deu para confirmar o envio: a resposta demorou demais. Seu pedido pode ter chegado. Se preferir, envie de novo; o que você escreveu continua aqui."
        : "Não foi possível enviar agora. Verifique sua conexão e tente de novo. O que você escreveu continua aqui.";
    } finally {
      clearTimeout(prazo);
      submitButton.disabled = false;
      submitButton.innerHTML = originalText;
    }
  });

  document.getElementById("feedback-ok").addEventListener("click", () => {
    feedback.hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });

  window.addEventListener("scroll", () => {
    header.classList.toggle("scrolled", window.scrollY > 50);
  }, { passive: true });
});
/* fim de script.js */
