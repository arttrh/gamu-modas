#!/usr/bin/env node
/**
 * Agente "usuário confuso": simula alguém que não entende muito de computador
 * (o público-alvo: a cliente e a dona da loja) clicando em tudo, errando de
 * propósito, voltando, clicando duas vezes, digitando bobagem nos campos.
 * Não é um teste de segurança — é um teste de uso: o que quebra, o que
 * confunde, o que devolve uma mensagem técnica demais pra uma pessoa leiga.
 *
 * Roda contra QUALQUER URL (padrão: http://localhost:4321, o `astro dev` local).
 * Nunca aponte pra produção sem saber o que está fazendo: ele cria pedidos de
 * verdade, mexe em produtos/estoque de verdade e no final do checkout
 * NAVEGA pra um link de WhatsApp (não manda mensagem nenhuma, só abre a página).
 *
 * uso:
 *   node scripts/agente-usuario-confuso.mjs [url] [senha-admin] [senha-precos]
 *
 * Saída: relatorios/usuario-confuso-<data>/relatorio.md (gitignorado) + resumo no terminal.
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.argv[2] || 'http://localhost:4321').replace(/\/$/, '');
const SENHA_ADMIN = process.argv[3] || 'gamu-dev';
const SENHA_PRECOS = process.argv[4] || 'preco-dev';
const AGORA = new Date().toISOString().replace(/[:.]/g, '-');
const DIR_SAIDA = path.join(process.cwd(), 'relatorios', `usuario-confuso-${AGORA}`);

/** @typedef {{nivel: 'bug'|'confuso'|'nota', onde: string, titulo: string, detalhe?: string, print?: string}} Achado */
/** @type {Achado[]} */
const achados = [];

function achar(nivel, onde, titulo, detalhe, print) {
  achados.push({ nivel, onde, titulo, detalhe, print });
  const marca = { bug: '🔴 BUG', confuso: '🟡 CONFUSO', nota: '⚪ nota' }[nivel];
  console.log(`${marca} [${onde}] ${titulo}${detalhe ? ' — ' + detalhe : ''}`);
}

/** Espera um tempinho — a pessoa leiga não clica na milésima de segundo. */
const hesitar = (ms = 400 + Math.random() * 900) => new Promise((r) => setTimeout(r, ms));

async function print(page, nome) {
  const arquivo = path.join(DIR_SAIDA, `${nome}.png`);
  try {
    await page.screenshot({ path: arquivo, fullPage: false });
    return path.relative(process.cwd(), arquivo);
  } catch {
    return undefined;
  }
}

/** Clica em algo que pode nem existir — pessoa leiga tenta mesmo assim, sem culpa se falhar. */
async function tentarClicar(page, seletor, { onde, vezes = 1, forca = false } = {}) {
  for (let i = 0; i < vezes; i++) {
    try {
      const alvo = page.locator(seletor).first();
      if (!(await alvo.count())) return false;
      await alvo.scrollIntoViewIfNeeded().catch(() => {});
      await alvo.click({ force: forca, timeout: 4000, delay: 50 + Math.random() * 200 }).catch(() => {});
      await hesitar(150);
    } catch (e) {
      achar('nota', onde, `Não consegui clicar em "${seletor}"`, String(e).slice(0, 160));
      return false;
    }
  }
  return true;
}

/**
 * Passos deliberados cujos 4xx/5xx são esperados (ex.: tentar senha errada de
 * propósito). Enquanto `esperando` é true nessa página, respostas e erros de
 * console não entram como achado — só ficam de nota se quiser debugar.
 */
function instalarEscutas(page, onde) {
  const estado = { esperando: false };
  page.on('console', (msg) => {
    if (estado.esperando) return;
    if (msg.type() !== 'error') return;
    const texto = msg.text();
    // Ruído genérico de recurso que falhou — o listener de `response` abaixo já
    // classifica isso por status; não contar a mesma coisa duas vezes.
    if (/Failed to load resource/i.test(texto)) return;
    achar('bug', onde, 'Erro no console do navegador', texto.slice(0, 300));
  });
  page.on('pageerror', (err) => {
    if (estado.esperando) return;
    achar('bug', onde, 'Exceção JavaScript não tratada', String(err).slice(0, 300));
  });
  page.on('response', (res) => {
    if (estado.esperando) return;
    const status = res.status();
    const url = res.url();
    if (status >= 500) achar('bug', onde, `Servidor quebrou: ${status} em ${url}`);
    else if (status === 404 && !url.includes('favicon')) achar('confuso', onde, `Link morto (404): ${url}`);
  });
  page.on('dialog', async (d) => {
    achar('nota', onde, `Alerta nativo do navegador apareceu: "${d.message().slice(0, 100)}"`);
    await d.dismiss().catch(() => {});
  });
  page.on('crash', () => achar('bug', onde, 'A página travou (crash) de verdade'));
  return estado;
}

/** Roda `fn` sem contar respostas/erros esperados (401, 404 de teste etc.) como achado. */
async function esperandoErro(estado, fn) {
  estado.esperando = true;
  try {
    return await fn();
  } finally {
    await hesitar(200);
    estado.esperando = false;
  }
}

function textoLegivel(msg) {
  // Pessoa leiga não entende jargão técnico, stack trace, nomes de função etc.
  if (!msg) return true;
  const jargao = /\b(undefined|null|NaN|TypeError|ReferenceError|stack|fetch failed|ECONNREFUSED|5\d\d|Internal Server Error)\b/i;
  return !jargao.test(msg);
}

// ───────────────────────── cliente confuso ─────────────────────────

async function clienteConfuso(browser) {
  const onde = 'loja (cliente)';
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });
  const page = await ctx.newPage();
  const estado = instalarEscutas(page, onde);

  await page.goto(`${BASE}/`, { waitUntil: 'load' }).catch((e) => achar('bug', onde, 'Home não carregou', String(e)));
  await hesitar();
  await print(page, '01-home');

  // Clica em tudo que balança na home, inclusive coisas decorativas
  for (const seletor of ['a:has-text("Ver catálogo")', 'button', 'a[href^="#"]']) {
    await tentarClicar(page, seletor, { onde }).catch(() => {});
  }
  await hesitar();

  // Abre o menu do celular e fecha sem escolher nada (gente confusa faz isso).
  // Recarrega antes: a varredura acima pode ter deixado outra janela aberta por cima.
  await page.goto(BASE + '/', { waitUntil: 'load' }).catch(() => {});
  await hesitar();
  await tentarClicar(page, '[data-abrir-menu]', { onde });
  await hesitar();
  const menuAberto = await page.locator('#menu:not([data-estado="fechado"]), #menu[open]').count(); // o menu agora é um painel (não <dialog>)
  if (!menuAberto) achar('confuso', onde, 'Toquei no menu e não vi nada abrir');
  else {
    await print(page, '02-menu-aberto');
    await tentarClicar(page, '[data-fechar-menu]', { onde });
  }

  // Vai pro catálogo, mas digitando a URL meio errada primeiro (erro de digitação típico)
  await esperandoErro(estado, async () => {
    const resp404 = await page.goto(`${BASE}/lojaa`, { waitUntil: 'load' }).catch(() => null);
    if (resp404) {
      const status = resp404.status();
      const corpo = await page.content();
      if (status === 404 && !/não encontr|not found|página.*existe/i.test(corpo)) {
        achar('confuso', onde, 'Página de "não encontrado" pode não estar clara pra quem não é técnico');
      }
      await print(page, '03-pagina-404');
    }
  });

  await page.goto(`${BASE}/loja`, { waitUntil: 'load' }).catch((e) => achar('bug', onde, '/loja não carregou', String(e)));
  await hesitar();

  // Busca gibberish, emoji, e campo vazio com espaço
  for (const termo of ['asdkjaslkdj', '🙂🙂🙂', '   ', '<script>', 'J-99999']) {
    const busca = page.locator('[data-busca]').first();
    if (await busca.count()) {
      await busca.fill('').catch(() => {});
      await busca.type(termo, { delay: 30 }).catch(() => {});
      await hesitar(500);
    }
  }
  const semResultado = await page
    .locator('[data-sem-resultado]:visible')
    .count()
    .catch(() => 0);
  if (semResultado) {
    const txt = (await page.locator('[data-sem-resultado]').innerText().catch(() => '')) || '';
    if (!textoLegivel(txt)) achar('confuso', onde, 'Mensagem de "nada encontrado" usa termo técnico', txt.slice(0, 150));
    await print(page, '04-busca-sem-resultado');
  }
  await page.locator('[data-busca]').first().fill('').catch(() => {});

  // Clica em várias seções do filtro rapidamente, sem padrão (confusão genuína)
  const botoesSecao = page.locator('[data-categoria]');
  const n = await botoesSecao.count();
  for (let i = 0; i < Math.min(n, 5); i++) {
    await botoesSecao
      .nth(Math.floor(Math.random() * n))
      .click({ timeout: 3000 })
      .catch(() => {});
    await hesitar(250);
  }

  // "Limpar filtros" só existe quando a busca dá zero resultados — não é um reset
  // geral. Pra garantir que sobrou alguma peça visível pra clicar, recarrega a
  // página limpa em vez de confiar em qualquer filtro que ficou ativo.
  await page.goto(`${BASE}/loja`, { waitUntil: 'load' }).catch(() => {});
  await hesitar();

  // Entra numa peça — só entre as visíveis (o grid guarda cards escondidos no DOM).
  // Algumas peças de exemplo vêm esgotadas de propósito (mostram "Avise-me quando
  // voltar" em vez do provador), então tenta algumas até achar uma com estoque.
  const linksPeca = page.locator('a[href^="/produto/"]:visible');
  const totalLinks = await linksPeca.count();
  let formProvador = null;
  let botaoProvador = null;
  for (let i = 0; i < Math.min(totalLinks, 6); i++) {
    await linksPeca
      .nth(i)
      .click()
      .catch(() => {});
    await page.waitForLoadState('load').catch(() => {});
    await hesitar(300);
    const forma = page.locator('[data-provador]').first();
    if (await forma.count()) {
      formProvador = forma;
      botaoProvador = forma.locator('[data-botao-provador]').first();
      break;
    }
    await page.goBack({ waitUntil: 'load' }).catch(() => {});
    await hesitar(300);
  }
  if (!formProvador) {
    achar('nota', onde, 'Não achei nenhuma peça com estoque entre as primeiras do catálogo (pode ser só coincidência dos dados de exemplo)');
  }
  await hesitar();
  await print(page, '05-pagina-produto');

  // Tenta pôr na sacola SEM escolher tamanho (erro clássico de usuário leigo) —
  // Provador.astro mostra um alerta visível ("Escolha um tamanho primeiro."), então
  // isso só é um achado real se o alerta não aparecer de verdade.
  if (botaoProvador && (await botaoProvador.count())) {
    await botaoProvador.click({ timeout: 3000 }).catch(() => {});
    await hesitar(300);
    const campoTamanho = formProvador.locator('[data-campo-tamanho]').first();
    const temErroVisivel = await campoTamanho.evaluate((el) => el.classList.contains('is-error')).catch(() => false);
    const mensagem = await formProvador.locator('[role="alert"]').first().innerText().catch(() => '');
    if (!temErroVisivel) achar('bug', onde, 'Cliquei em "Pôr na sacola" sem escolher tamanho e o aviso visual não apareceu');
    else if (mensagem && !textoLegivel(mensagem)) achar('confuso', onde, 'Aviso de "escolha o tamanho" não está em linguagem simples', mensagem.slice(0, 150));
    await print(page, '06-sem-tamanho');
  } else if (formProvador) {
    achar('bug', onde, 'Achei a peça mas não achei o botão "Pôr na sacola" dentro do provador');
  }

  if (formProvador) {
    // Agora escolhe tamanho e cor certinho, mas clica ADICIONAR várias vezes seguidas (duplo-clique nervoso)
    const tamanhoDisponivel = formProvador.locator('input[name="tamanho"]:not(:disabled)').first();
    if (await tamanhoDisponivel.count()) {
      await tamanhoDisponivel.click({ timeout: 3000, force: true }).catch(() => {});
    } else {
      achar('nota', onde, 'Nenhum tamanho com estoque disponível nessa peça pra testar a adição');
    }
    const corDisponivel = formProvador.locator('input[name="cor"]').first();
    if (await corDisponivel.count()) await corDisponivel.click({ timeout: 3000, force: true }).catch(() => {});
    await hesitar();
    for (let i = 0; i < 6; i++) {
      await botaoProvador.click({ timeout: 2000, force: true }).catch(() => {});
      await hesitar(80);
    }
    await print(page, '07-depois-de-clicar-varias-vezes');
  }

  // Abre a sacola e tenta aumentar a quantidade usando os botões de + repetidamente
  await tentarClicar(page, '[data-abrir-sacola]', { onde });
  await hesitar();
  await print(page, '08-sacola-aberta');
  const botaoMais = page.locator('[data-item-mais]').first();
  if (await botaoMais.count()) {
    for (let i = 0; i < 15; i++) {
      await botaoMais.click({ timeout: 2000 }).catch(() => {});
      await hesitar(60);
    }
    await print(page, '09-quantidade-no-maximo');
  } else {
    achar('nota', onde, 'Sacola sem itens pra testar os botões de quantidade (o item anterior pode não ter entrado)');
  }

  // Tenta o campo de cupom com código inválido
  const campoCupom = page.locator('[data-cupom-campo]').first();
  if (await campoCupom.count()) {
    await campoCupom.fill('CUPOM-QUE-NAO-EXISTE-123').catch(() => {});
    await esperandoErro(estado, async () => {
      await page.locator('[data-cupom-aplicar]').first().click({ timeout: 3000 }).catch(() => {});
      await hesitar(600);
    });
    const msgCupom = await page.locator('[data-cupom-msg]').first().innerText().catch(() => '');
    if (msgCupom && !textoLegivel(msgCupom)) achar('confuso', onde, 'Mensagem de cupom inválido não é clara pra leigo', msgCupom.slice(0, 150));
    else if (!msgCupom) achar('confuso', onde, 'Tentei um cupom inválido e não vi nenhuma mensagem de resposta');
    await print(page, '10-cupom-invalido');
  }

  // Muda o tipo de entrega pra "entrega" e digita um CEP errado de propósito
  const tipoEntrega = page.locator('input[data-tipo-entrega][value="entrega"]').first();
  if (await tipoEntrega.count()) {
    await tipoEntrega.click({ force: true }).catch(() => {});
    await hesitar(300);
    const campoCep = page.locator('[data-end="cep"]').first();
    if (await campoCep.count()) {
      await campoCep.fill('00000000').catch(() => {});
      await campoCep.blur().catch(() => {});
      await hesitar(900);
      const avisoCep = await page.locator('[data-cep-aviso]').first().innerText().catch(() => '');
      if (avisoCep && !textoLegivel(avisoCep)) achar('confuso', onde, 'Aviso de CEP inválido não é claro pra leigo', avisoCep.slice(0, 150));
      await print(page, '11-cep-invalido');
    }
  }

  // Preenche o nome com coisas estranhas e tenta finalizar o pedido de verdade
  // (vai gerar um pedido real e, ao final, navegar pra um link do WhatsApp sem
  // enviar nenhuma mensagem sozinho — é só a página abrindo).
  const campoNome = page.locator('[data-sacola-nome]').first();
  if (await campoNome.count()) {
    await campoNome.fill('🙂 '.repeat(30)).catch(() => {});
  }
  const botaoFinalizar = page.locator('[data-sacola-finalizar]').first();
  if (await botaoFinalizar.count()) {
    // Clica rápido 3x de propósito (duplo-clique nervoso); o botão se desabilita
    // sozinho na primeira resposta, então as outras só testam se trava alguma coisa.
    for (let i = 0; i < 3; i++) {
      await botaoFinalizar.click({ timeout: 3000, force: true }).catch(() => {});
      await hesitar(120);
    }
    await hesitar(1500);
    await print(page, '12-depois-de-finalizar-varias-vezes');
    const erroFinal = await page.locator('[data-sacola-erro]:visible').first().innerText().catch(() => '');
    if (erroFinal && !textoLegivel(erroFinal)) achar('confuso', onde, 'Mensagem ao finalizar o pedido não é clara pra leigo', erroFinal.slice(0, 150));
  } else {
    achar('confuso', onde, 'Não achei o botão de finalizar pedido pra testar');
  }

  // Aperta "voltar" do navegador logo depois de pedir (gente confusa faz isso o tempo todo)
  await page.goBack({ waitUntil: 'load' }).catch(() => {});
  await hesitar();
  await page.goBack({ waitUntil: 'load' }).catch(() => {});
  await print(page, '13-depois-de-varios-voltar');

  await ctx.close();
}

// ───────────────────────── admin confuso ─────────────────────────

async function adminConfuso(browser) {
  const onde = 'admin';
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'pt-BR' });
  const page = await ctx.newPage();
  const estado = instalarEscutas(page, onde);

  await page.goto(`${BASE}/admin`, { waitUntil: 'load' }).catch((e) => achar('bug', onde, '/admin não redirecionou direito', String(e)));
  await hesitar();
  if (!/\/admin\/login/.test(page.url())) achar('bug', onde, 'Entrei em /admin sem estar logada e não caiu no login');
  await print(page, '01-tela-login');

  // Erra a senha 2 vezes de propósito (gente esquece senha) — 401 aqui é esperado.
  // Só 2 pra não bater sozinho no limite de 6 tentativas/15min que o painel já impõe
  // (esse limite é testado de verdade logo abaixo, não precisa gastar tentativas aqui).
  let erroUltimaTentativa = '';
  await esperandoErro(estado, async () => {
    for (const tentativa of ['123456', 'senha']) {
      await page.locator('input[name="senha"]').fill(tentativa).catch(() => {});
      await page.locator('button[type="submit"]').click({ timeout: 4000 }).catch(() => {});
      await hesitar(600);
      erroUltimaTentativa = await page.locator('[data-erro]:visible').innerText().catch(() => '');
      if (erroUltimaTentativa && !textoLegivel(erroUltimaTentativa)) achar('confuso', onde, 'Mensagem de senha errada usa termo técnico', erroUltimaTentativa);
    }
  });
  await print(page, '02-senha-errada-varias-vezes');

  // Agora acerta
  await page.locator('input[name="senha"]').fill(SENHA_ADMIN).catch(() => {});
  await page.locator('button[type="submit"]').click({ timeout: 4000 }).catch(() => {});
  await page.waitForLoadState('load').catch(() => {});
  await hesitar();
  if (!/\/admin\/?$/.test(new URL(page.url()).pathname)) {
    const erroFinal = await page.locator('[data-erro]:visible').innerText().catch(() => '');
    if (/muitas tentativas/i.test(erroFinal)) {
      achar('nota', onde, 'Limite de tentativas de login (6/15min) bloqueou o teste — isso é o limitador de força bruta funcionando, não um bug. Espere 15min ou reinicie o `astro dev` antes de rodar de novo.');
    } else {
      achar('bug', onde, 'Mesmo com a senha certa não entrou no painel', erroFinal || page.url());
    }
    await ctx.close();
    return;
  }
  await print(page, '03-painel-resumo');

  // Clica em tudo que não é link de navegação, só pra ver se quebra — menos o
  // botão de sair (data-sair), senão derruba a própria sessão no meio do teste.
  await tentarClicar(page, 'button:not([data-sair]), [role="button"]:not([data-sair])', { onde, vezes: 3 });
  await hesitar();

  /** Garante que a sessão ainda está logada antes de seguir pra próxima seção; se caiu, loga de novo. */
  async function garantirLogada(ondeEstava) {
    if (/\/admin\/login/.test(page.url())) {
      achar('bug', onde, `Sessão caiu sozinha em algum momento antes de "${ondeEstava}" (sem eu ter clicado em Sair de propósito)`, page.url());
      await page.locator('input[name="senha"]').fill(SENHA_ADMIN).catch(() => {});
      await page.locator('button[type="submit"]').click({ timeout: 4000 }).catch(() => {});
      await page.waitForLoadState('load').catch(() => {});
      await hesitar();
    }
  }

  // Produtos: abre a primeira peça, tenta mexer no estoque e no preço
  await page.goto(`${BASE}/admin/produtos`, { waitUntil: 'load' }).catch(() => {});
  await hesitar();
  await garantirLogada('lista de produtos');
  await print(page, '04-lista-produtos');
  const primeiroProduto = page.locator('a[href^="/admin/produtos/"]').first();
  if (await primeiroProduto.count()) {
    await primeiroProduto.click().catch(() => {});
    await page.waitForLoadState('load').catch(() => {});
    await hesitar();
    await print(page, '05-editar-produto');

    // Preço fica bloqueado por padrão atrás da "senha de preços" — tenta mexer
    // sem desbloquear primeiro (deve continuar desabilitado).
    const campoPreco = page.locator('input[name="preco"]').first();
    const desabilitadoAntes = await campoPreco.isDisabled().catch(() => false);
    if (!desabilitadoAntes) achar('bug', onde, 'Campo de preço não estava bloqueado antes de digitar a senha de preços');

    // Tenta a senha de preços errada de propósito.
    const botaoDesbloquear = page.locator('[data-precos-acao]').first();
    if (await botaoDesbloquear.count()) {
      await botaoDesbloquear.click({ timeout: 3000 }).catch(() => {});
      await hesitar(300);
      await esperandoErro(estado, async () => {
        await page.locator('#dialogo-precos input[name="senha"]').fill('senha-errada-123').catch(() => {});
        await page.locator('#dialogo-precos button[type="submit"]').click({ timeout: 3000 }).catch(() => {});
        await hesitar(500);
      });
      const erroPrecos = await page.locator('[data-precos-erro]:visible').first().innerText().catch(() => '');
      if (erroPrecos && !textoLegivel(erroPrecos)) achar('confuso', onde, 'Mensagem de senha de preços errada usa termo técnico', erroPrecos.slice(0, 150));
      await print(page, '06-senha-precos-errada');

      // Agora acerta a senha de preços pra poder testar o campo de verdade.
      await page.locator('#dialogo-precos input[name="senha"]').fill(SENHA_PRECOS).catch(() => {});
      await page.locator('#dialogo-precos button[type="submit"]').click({ timeout: 3000 }).catch(() => {});
      let liberou = false;
      for (let i = 0; i < 16 && !liberou; i++) {
        liberou = await campoPreco.isEnabled().catch(() => false);
        if (!liberou) await hesitar(250);
      }
      if (!liberou) achar('bug', onde, 'Digitei a senha de preços certa e o campo de preço continuou bloqueado');
      await print(page, '07-precos-liberados');
    } else {
      achar('nota', onde, 'Não achei o botão "Desbloquear preços" nessa tela');
    }

    // Estoque por tamanho: tenta valores ruins no primeiro campo de estoque que achar.
    const campoEstoque = page.locator('[aria-label^="Estoque do tamanho"]').first();
    if (await campoEstoque.count()) {
      for (const valorRuim of ['abc', '-5', '999999999']) {
        await campoEstoque.fill(valorRuim).catch(() => {});
        await campoEstoque.dispatchEvent('input').catch(() => {});
        await hesitar(300);
      }
      const valorFinal = await campoEstoque.inputValue().catch(() => '');
      if (valorFinal === 'abc' || valorFinal === '-5') achar('bug', onde, 'Campo de estoque aceitou um valor que não é número válido', `valor ficou: "${valorFinal}"`);
    } else {
      achar('nota', onde, 'Essa peça não tem nenhum tamanho cadastrado pra testar o campo de estoque');
    }
    await print(page, '08-estoque-valor-estranho');

    // Apaga o nome da peça (deixa vazio) e tenta salvar
    const campoNome = page.locator('input[name="nome"]').first();
    if (await campoNome.count()) {
      await campoNome.fill('').catch(() => {});
      const botaoSalvar = page.locator('[data-salvar]').first();
      await botaoSalvar.click({ timeout: 3000 }).catch(() => {});
      await hesitar(500);
      const erroSalvar = await page.locator('[data-erro]:visible').first().innerText().catch(() => '');
      if (erroSalvar && !textoLegivel(erroSalvar)) achar('confuso', onde, 'Erro ao salvar produto com nome vazio não é claro', erroSalvar.slice(0, 150));
      if (!erroSalvar) achar('bug', onde, 'Tentei salvar produto sem nome e não vi nenhum aviso');
      await print(page, '09-tentou-salvar-sem-nome');
    }

    // Sai sem salvar de propósito (navega direto), pra ver se perde o que editou sem avisar
    await page.goto(`${BASE}/admin/produtos`, { waitUntil: 'load' }).catch(() => {});
  } else {
    achar('nota', onde, 'Nenhum produto cadastrado pra testar a tela de edição');
  }

  // Tenta subir uma "foto" que não é imagem de verdade (no cadastro de produto novo)
  await page.goto(`${BASE}/admin/produtos/novo`, { waitUntil: 'load' }).catch(() => {});
  await hesitar();
  await garantirLogada('cadastro de produto novo');
  const inputArquivo = page.locator('input[type="file"]').first();
  if (await inputArquivo.count()) {
    const falso = path.join(DIR_SAIDA, 'nao-e-foto.jpg');
    await writeFile(falso, 'isto não é uma imagem, é texto puro fingindo ser .jpg');
    await inputArquivo.setInputFiles(falso).catch(() => {});
    // O navegador tenta decodificar a "foto" (createImageBitmap) antes de mandar pro
    // servidor — isso é assíncrono e pode levar mais de 1s pra rejeitar.
    await hesitar(3000);
    const erroUpload = await page.locator('#toast').innerText().catch(() => '');
    if (!erroUpload) achar('bug', onde, 'Subi um arquivo de texto disfarçado de .jpg e nada reclamou na tela');
    else if (!textoLegivel(erroUpload) || /^the source image|could not be decoded/i.test(erroUpload))
      achar('confuso', onde, 'Erro ao subir uma "foto" inválida aparece em inglês/técnico (mensagem do navegador vaza por não cair no aviso em português)', erroUpload.slice(0, 150));
    await print(page, '10-upload-arquivo-fake');
  }

  // Pedidos: muda status sem motivo, várias vezes seguidas
  await page.goto(`${BASE}/admin/pedidos`, { waitUntil: 'load' }).catch(() => {});
  await hesitar();
  await garantirLogada('lista de pedidos');
  await print(page, '11-lista-pedidos');
  const seletorStatus = page.locator('select, [data-status]').first();
  if (await seletorStatus.count()) {
    for (let i = 0; i < 3; i++) {
      await seletorStatus.click().catch(() => {});
      await hesitar(200);
    }
  } else {
    achar('nota', onde, 'Sem pedidos pra testar mudança de status (lista vazia é esperado em instalação nova)');
  }

  // Config da loja: apaga o WhatsApp e tenta salvar
  await page.goto(`${BASE}/admin/config`, { waitUntil: 'load' }).catch(() => {});
  await hesitar();
  await garantirLogada('config da loja');
  await print(page, '12-config-loja');
  const campoZap = page.locator('input[name="whatsapp"]').first();
  if (await campoZap.count()) {
    const original = await campoZap.inputValue().catch(() => '');
    await campoZap.fill('abc').catch(() => {});
    const botaoSalvarConfig = page.locator('button[type="submit"]').first();
    await botaoSalvarConfig.click({ timeout: 3000 }).catch(() => {});
    await hesitar(500);
    const erroConfig = await page.locator('[role="alert"], .toast').first().innerText().catch(() => '');
    if (erroConfig && !textoLegivel(erroConfig)) achar('confuso', onde, 'Erro ao salvar WhatsApp inválido não é claro', erroConfig.slice(0, 150));
    await print(page, '13-whatsapp-invalido');
    // devolve o valor original pra não estragar a configuração de verdade
    if (original) {
      await campoZap.fill(original).catch(() => {});
      await botaoSalvarConfig.click({ timeout: 3000 }).catch(() => {});
      await hesitar(300);
    }
  }

  // Sai (logout) e aperta "voltar" pra ver se o painel ainda aparece guardado (cache)
  await tentarClicar(page, 'button:has-text("Sair"), a:has-text("Sair")', { onde });
  await hesitar();
  await page.goBack({ waitUntil: 'load' }).catch(() => {});
  await hesitar(400);
  const aindaLogada = await page
    .locator('nav, [data-painel]')
    .count()
    .catch(() => 0);
  const urlDepoisDeVoltar = page.url();
  if (/\/admin(\/|$)/.test(new URL(urlDepoisDeVoltar).pathname) && !/\/login/.test(urlDepoisDeVoltar) && aindaLogada) {
    await print(page, '14-depois-de-sair-e-voltar');
    achar('nota', onde, 'Depois de sair e apertar "voltar", a tela do painel aparece por um instante (cache do navegador) antes de redirecionar — comum, mas vale checar com Cache-Control');
  }

  await ctx.close();
}

async function main() {
  await mkdir(DIR_SAIDA, { recursive: true });
  console.log(`Alvo: ${BASE}`);
  console.log(`Relatório em: ${DIR_SAIDA}\n`);

  const executavel = process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined;
  const browser = await chromium.launch({ headless: true, executablePath: executavel, args: ['--no-sandbox'] });

  try {
    await clienteConfuso(browser);
  } catch (e) {
    achar('bug', 'loja (cliente)', 'O próprio roteiro de teste quebrou no meio (pode indicar um fluxo bem diferente do esperado)', String(e).slice(0, 300));
  }
  try {
    await adminConfuso(browser);
  } catch (e) {
    achar('bug', 'admin', 'O próprio roteiro de teste quebrou no meio', String(e).slice(0, 300));
  }

  await browser.close();

  const bugs = achados.filter((a) => a.nivel === 'bug');
  const confusos = achados.filter((a) => a.nivel === 'confuso');
  const notas = achados.filter((a) => a.nivel === 'nota');

  const linha = (a) => `- **${a.titulo}**${a.detalhe ? ` — ${a.detalhe}` : ''} _(${a.onde}${a.print ? `, print: ${a.print}` : ''})_`;
  const md = [
    `# Relatório do agente "usuário confuso"`,
    ``,
    `Alvo testado: \`${BASE}\``,
    `Gerado em: ${new Date().toLocaleString('pt-BR')}`,
    ``,
    `## 🔴 Bugs de verdade (${bugs.length})`,
    bugs.length ? bugs.map(linha).join('\n') : '_Nenhum encontrado nesta rodada._',
    ``,
    `## 🟡 Pontos confusos pra quem não entende de tecnologia (${confusos.length})`,
    confusos.length ? confusos.map(linha).join('\n') : '_Nenhum encontrado nesta rodada._',
    ``,
    `## ⚪ Notas (${notas.length})`,
    notas.length ? notas.map(linha).join('\n') : '_Nenhuma._',
    ``,
  ].join('\n');

  await writeFile(path.join(DIR_SAIDA, 'relatorio.md'), md);
  console.log(`\n${bugs.length} bug(s), ${confusos.length} ponto(s) confuso(s), ${notas.length} nota(s).`);
  console.log(`Relatório completo: ${path.join(DIR_SAIDA, 'relatorio.md')}`);
}

main().catch((e) => {
  console.error('Falha ao rodar o agente:', e);
  process.exit(1);
});
