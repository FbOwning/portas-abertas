const test = require('node:test');
const assert = require('node:assert');
const C = require('../config.js');
const { createEngine } = require('../engine.js');
const Amigos = require('../amigos.js');
const Nuvem = require('../nuvem.js');

const T0 = 1.8e12;
const novo = (wins = 3) => {
  const E = createEngine(C, () => 0.5);
  const s = E.newGame(T0, { run: wins + 1, wins });
  s.tutorialDone = true; s.ramo = 'loja';
  return { E, s };
};

test('normalizarNome: tira @ e espaço, minúsculas, 3 a 15 de a-z 0-9 _', () => {
  assert.strictEqual(Amigos.normalizarNome('@Gabriel '), 'gabriel');
  assert.strictEqual(Amigos.normalizarNome('Ze_da_Loja1'), 'ze_da_loja1');
  assert.strictEqual(Amigos.normalizarNome('ab'), null);
  assert.strictEqual(Amigos.normalizarNome('joão'), null);
  assert.strictEqual(Amigos.normalizarNome('nome com espaco'), null);
  assert.strictEqual(Amigos.normalizarNome('a'.repeat(16)), null);
  assert.strictEqual(Amigos.normalizarNome(null), null);
});

test('vitrine: só o que o amigo vê, sem e-mail, e cabe em 8 KB', () => {
  const { E, s } = novo(5);
  s.nomeLoja = 'Mercadinho da Ana'; s.stats.totalEarned = 123456;
  s.settings.email = 'alguem@exemplo.com';
  const v = Amigos.vitrineDe(s, E, C, '7.0');
  assert.deepStrictEqual(Object.keys(v).sort(), ['loja', 'nomeLoja', 'ramo', 'titulo', 'total', 'versao', 'visual', 'wins'].sort());
  assert.strictEqual(v.wins, 5); assert.strictEqual(v.loja, 6); assert.strictEqual(v.total, 123456);
  assert.strictEqual(v.nomeLoja, 'Mercadinho da Ana');
  assert.ok(v.visual.dono && v.visual.loja);
  const txt = JSON.stringify(v);
  assert.ok(!/@/.test(txt), 'não leva e-mail');
  assert.ok(txt.length <= 8192);
  s.nomeLoja = 'x'.repeat(20000);
  assert.ok(JSON.stringify(Amigos.vitrineDe(s, E, C, '7.0')).length <= 8192, 'corta o que for grande');
});

function rpcFalso(respostas) {
  const chamadas = [];
  const rpc = async (nome, args) => {
    chamadas.push([nome, args]);
    const r = respostas[nome];
    if (r instanceof Error || (r && r.offline) || (r && r.codigo)) throw r;
    return typeof r === 'function' ? r(args) : r;
  };
  return { rpc, chamadas };
}

test('carregar junta perfil e amigos; estado guarda a última resposta', async () => {
  const { rpc, chamadas } = rpcFalso({
    meu_perfil: { nome: 'eu_mesmo', nome_mudado_em: '2026-12-01T00:00:00Z' },
    meus_amigos: { amigos: [{ nome: 'ana', vitrine: { wins: 2 }, presente_hoje: false }], recebidos: ['bia'], enviados: [] },
  });
  const a = Amigos.criar({ rpc });
  const r = await a.carregar();
  assert.deepStrictEqual(r, { ok: true });
  assert.strictEqual(a.estado().nome, 'eu_mesmo');
  assert.strictEqual(a.estado().amigos.length, 1);
  assert.deepStrictEqual(a.estado().recebidos, ['bia']);
  assert.deepStrictEqual(chamadas.map((c) => c[0]).sort(), ['meu_perfil', 'meus_amigos']);
});

test('sem @nome não chama meus_amigos', async () => {
  const { rpc, chamadas } = rpcFalso({ meu_perfil: { nome: null } });
  const a = Amigos.criar({ rpc });
  assert.deepStrictEqual(await a.carregar(), { ok: true });
  assert.strictEqual(a.estado().nome, null);
  assert.deepStrictEqual(chamadas.map((c) => c[0]), ['meu_perfil']);
});

test('ações chamam a função certa com o nome limpo', async () => {
  const { rpc, chamadas } = rpcFalso({ definir_nome: 'novo_nome', pedir_amizade: 'pedido', responder_pedido: null,
    desfazer_amizade: null, enviar_presente: null, resgatar_presentes: ['ana', 'bia'],
    meu_perfil: { nome: 'novo_nome' }, meus_amigos: { amigos: [], recebidos: [], enviados: [] } });
  const a = Amigos.criar({ rpc });
  assert.deepStrictEqual(await a.definirNome('@Novo_Nome'), { ok: true, nome: 'novo_nome' });
  assert.deepStrictEqual(await a.pedir(' @Ana'), { ok: true, resultado: 'pedido' });
  assert.deepStrictEqual(await a.responder('bia', true), { ok: true });
  assert.deepStrictEqual(await a.desfazer('ana'), { ok: true });
  assert.deepStrictEqual(await a.presentear('ana'), { ok: true });
  assert.deepStrictEqual(await a.resgatar(), { ok: true, de: ['ana', 'bia'] });
  const nomes = chamadas.map((c) => c[0]);
  for (const f of ['definir_nome', 'pedir_amizade', 'responder_pedido', 'desfazer_amizade', 'enviar_presente', 'resgatar_presentes']) assert.ok(nomes.includes(f), f);
  assert.deepStrictEqual(chamadas.find((c) => c[0] === 'definir_nome')[1], { p_nome: 'novo_nome' });
  assert.deepStrictEqual(chamadas.find((c) => c[0] === 'pedir_amizade')[1], { p_nome: 'ana' });
  assert.deepStrictEqual(chamadas.find((c) => c[0] === 'responder_pedido')[1], { p_nome: 'bia', p_aceitar: true });
});

test('nome inválido nem chama o servidor', async () => {
  const { rpc, chamadas } = rpcFalso({});
  const a = Amigos.criar({ rpc });
  assert.deepStrictEqual(await a.definirNome('jo'), { ok: false, motivo: 'nome_formato' });
  assert.deepStrictEqual(await a.pedir('joão'), { ok: false, motivo: 'nao_achei' });
  assert.strictEqual(chamadas.length, 0);
});

test('erro do servidor vira motivo; sem internet vira offline e não lança', async () => {
  const { rpc } = rpcFalso({ definir_nome: { codigo: 'nome_ocupado' }, pedir_amizade: { offline: true },
    meu_perfil: new Error('rede') });
  const a = Amigos.criar({ rpc });
  assert.deepStrictEqual(await a.definirNome('ocupado'), { ok: false, motivo: 'nome_ocupado' });
  assert.deepStrictEqual(await a.pedir('ana'), { ok: false, motivo: 'offline' });
  const r = await a.carregar();
  assert.strictEqual(r.ok, false);
});

test('textoErro tem frase para cada código e um padrão', () => {
  for (const k of ['nome_formato', 'nome_feio', 'nome_ocupado', 'nome_cedo', 'sem_nome', 'nao_achei', 'voce_mesmo',
    'ja_amigos', 'limite_amigos', 'limite_pedidos', 'nao_amigo', 'ja_mandou', 'offline']) {
    assert.ok(Amigos.textoErro(k).length > 5, k);
  }
  assert.ok(Amigos.textoErro('qualquer_coisa').length > 5);
});

test('subirVitrine manda a vitrine; sem @nome não manda', async () => {
  const { E, s } = novo(2);
  const { rpc, chamadas } = rpcFalso({ meu_perfil: { nome: 'eu' }, meus_amigos: { amigos: [], recebidos: [], enviados: [] }, atualizar_vitrine: null });
  const a = Amigos.criar({ rpc });
  assert.deepStrictEqual(await a.subirVitrine(s, E, C, '7.0'), { ok: false, motivo: 'sem_nome' });
  await a.carregar();
  assert.deepStrictEqual(await a.subirVitrine(s, E, C, '7.0'), { ok: true });
  const c = chamadas.find((x) => x[0] === 'atualizar_vitrine');
  assert.strictEqual(c[1].p.wins, 2);
});

test('traduzirRpc no nuvem.js: o código do servidor vem na mensagem', () => {
  assert.deepStrictEqual(Nuvem.codigoRpc({ message: 'nome_ocupado' }), 'nome_ocupado');
  assert.deepStrictEqual(Nuvem.codigoRpc({ message: 'algo estranho' }), null);
});

test('presente de amigo: 10 min de vendas cada, no máximo 5 por dia, dia novo zera', () => {
  const { E, s } = novo(3);
  s.cash = 0;
  const um = E.baseSalesPerMin(s) * C.amigos.presenteMin;
  let r = E.receberPresentesAmigos(s, 3, '2026-12-21');
  assert.strictEqual(r.contados, 3);
  assert.ok(Math.abs(r.valor - 3 * um) < 1e-6);
  assert.ok(Math.abs(s.cash - 3 * um) < 1e-6);
  r = E.receberPresentesAmigos(s, 4, '2026-12-21');
  assert.strictEqual(r.contados, 2, 'só faltavam 2 para 5');
  r = E.receberPresentesAmigos(s, 1, '2026-12-21');
  assert.deepStrictEqual(r, { contados: 0, valor: 0 });
  r = E.receberPresentesAmigos(s, 1, '2026-12-22');
  assert.strictEqual(r.contados, 1, 'dia novo');
  assert.strictEqual(s.stats.totalEarned, 0, 'como o bônus diário: entra no caixa, não na meta');
});

test('o limite do dia sobrevive ao salvar e a vender a loja', () => {
  const { E, s } = novo(3);
  E.receberPresentesAmigos(s, 5, '2026-12-21');
  const s2 = E.deserialize(E.serialize(s), T0);
  assert.deepStrictEqual(E.receberPresentesAmigos(s2, 1, '2026-12-21'), { contados: 0, valor: 0 });
});

test('visualSeguro: só aceita o que existe no jogo (vitrine vem de outro jogador)', () => {
  const { E, s } = novo(2);
  const bom = E.visualAtual(s);
  assert.deepStrictEqual(Amigos.visualSeguro(bom, C), bom);
  const ruim = JSON.parse(JSON.stringify(bom));
  const espDono = Object.keys(C.visual.dono)[0];
  ruim.dono[espDono] = '"><script>alert(1)</script>';
  ruim.loja.inventado = 'x';
  const v = Amigos.visualSeguro(ruim, C);
  assert.strictEqual(v.dono[espDono], C.visual.dono[espDono].padrao);
  assert.ok(!('inventado' in v.loja));
  assert.deepStrictEqual(Amigos.visualSeguro(null, C), Amigos.visualSeguro({}, C));
  assert.ok(Amigos.visualSeguro('lixo', C).dono);
});
