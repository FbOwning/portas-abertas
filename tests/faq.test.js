const test = require('node:test');
const assert = require('node:assert/strict');
const CONFIG = require('../config.js');
const { faq } = require('../faq.js');

test('faq: temas com perguntas e respostas preenchidas', () => {
  const temas = faq(CONFIG);
  assert.ok(temas.length >= 10);
  for (const t of temas) {
    assert.ok(t.titulo && t.icone, 'tema sem título');
    assert.ok(t.perguntas.length >= 2, t.titulo);
    for (const q of t.perguntas) {
      assert.ok(q.p.endsWith('?'), q.p);
      assert.ok(q.r.length > 20, q.p);
      assert.doesNotMatch(q.p + q.r, /undefined|NaN|null|\[object/, q.p);
    }
  }
});
test('faq: os números vêm da configuração', () => {
  const C = JSON.parse(JSON.stringify(CONFIG));
  C.despesa.imposto = 0.42; C.encomendas.prazoSeg = 200; C.crise.acoes.emprestimo.divida.parteDasVendas = 0.33;
  const txt = JSON.stringify(faq(C));
  assert.match(txt, /42%/); assert.match(txt, /3 min 20 s/); assert.match(txt, /33%/);
});
test('faq: uma pergunta por peça e os ramos novos, com números do config', () => {
  const C = JSON.parse(JSON.stringify(CONFIG));
  C.ramos.padaria.peca.poder.duracaoSeg = 77; C.ramos.padaria.peca.poder.recargaSeg = 333;
  const temas = faq(C), txt = JSON.stringify(temas);
  const pecas = temas.find((t) => /Peças/.test(t.titulo));
  assert.ok(pecas, 'tema das peças');
  for (const nome of ['Vitrine', 'Forno', 'Ilha de ofertas', 'Provador']) assert.ok(pecas.perguntas.some((q) => q.p.includes(nome)), nome);
  assert.match(txt, /1 min 17 s/); assert.match(txt, /5 min 33 s/);
  assert.match(txt, /Mercadinho/); assert.match(txt, /Loja de roupas/); assert.match(txt, /Data especial|datas especiais/i);
  // ordenados pela liberação (o Mercadinho junto da Padaria)
  const ramosQ = temas.find((t) => /Ramos/.test(t.titulo)).perguntas[0].r;
  assert.ok(ramosQ.indexOf('Mercadinho') < ramosQ.indexOf('Oficina'));
});

test('faq: peças da 2b com efeito certo (VIP e entrega)', () => {
  const temas = faq(CONFIG);
  const pecas = temas.find((t) => /Peças/.test(t.titulo));
  for (const nome of ['Elevador de carro', 'Cadeira com espelho', 'Moto de entrega', 'Balcão de receitas']) assert.ok(pecas.perguntas.some((q) => q.p.includes(nome)), nome);
  const r = (nome) => pecas.perguntas.find((q) => q.p.includes(nome)).r;
  assert.match(r('Cadeira'), /VIP/); assert.match(r('Cadeira'), /1,5x mais VIP/);
  assert.match(r('Moto'), /entrega/i);
  assert.doesNotMatch(JSON.stringify(temas), /NaN|undefined|\(\)/);
  assert.ok(pecas.perguntas.some((q) => q.p === 'Como funciona a Moto de entrega?'));
});

test('texto do toque (explicação da 1ª vez e FAQ): certo para cada peça', () => {
  const { efeitoToque } = require('../faq.js');
  const t = (r) => efeitoToque(CONFIG.ramos[r].peca.toque.bonus, CONFIG.ramos[r].peca);
  assert.match(t('salao'), /o próximo cliente vira VIP/);
  assert.match(t('pizzaria'), /entrega/);
  assert.match(t('oficina'), /^o próximo cliente gasta 50% a mais$/);
  assert.match(t('farmacia'), /os próximos 3 clientes gastam/);
  assert.match(t('loja'), /entra um cliente/);
  assert.match(t('mercadinho'), /levam 2 itens/);
});
test('faq: pets, Faísca, semanais e aparência, com números do config', () => {
  const C = JSON.parse(JSON.stringify(CONFIG));
  C.faisca.intervaloSeg = [600, 660]; C.faisca.douradoMinutos = 9; C.missoesSemana.estrelas = 2;
  const temas = faq(C), txt = JSON.stringify(temas);
  const pets = temas.find((t) => /Pets/.test(t.titulo));
  assert.ok(pets && pets.perguntas.length >= 3, 'tema dos pets');
  assert.match(txt, /Faísca/); assert.match(txt, /10 a 11 min/); assert.match(txt, /9 minutos de vendas/);
  assert.match(txt, /semana/i); assert.match(txt, /\+2 ⭐/); assert.match(txt, /segunda-feira/);
  assert.match(txt, /Modo escuro/);
});

test('faq: Sorveteria e Pet shop (pico e peças) com números do config', () => {
  const C = JSON.parse(JSON.stringify(CONFIG));
  C.ramos.sorveteria.picoPorHora[0].x = 1.7; C.ramos.sorveteria.chuvaClientes = 0.25;
  const temas = faq(C), txt = JSON.stringify(temas);
  const pecas = temas.find((t) => /Peças/.test(t.titulo));
  assert.ok(pecas.perguntas.some((q) => q.p === 'Como funciona o Balcão de sabores?'));
  assert.ok(pecas.perguntas.some((q) => q.p === 'Como funciona a Banheira de banho e tosa?'));
  assert.match(txt, /Sorveteria/); assert.match(txt, /Pet shop/);
  assert.match(txt, /12h às 17h/); assert.match(txt, /1,7×/); assert.match(txt, /75%/);
});

test('faq: botão rápido e música', () => {
  const txt = JSON.stringify(faq(JSON.parse(JSON.stringify(CONFIG))));
  assert.match(txt, /botão rápido de evolução/); assert.match(txt, /🎵 Música/);
});

test('faq: explica o concorrente com os números do config', () => {
  const todas = faq(CONFIG).flatMap((t) => t.perguntas);
  const q = todas.find((x) => x.p === 'O que é o concorrente?');
  assert.ok(q, 'pergunta do concorrente');
  assert.match(q.r, /20%/);
  assert.match(q.r, /6 h/);
  assert.match(q.r, /15 min/);
});
