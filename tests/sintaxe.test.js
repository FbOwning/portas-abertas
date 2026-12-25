// Os arquivos da tela não são carregados pelos outros testes: aqui pelo menos precisam ser JavaScript válido
const test = require('node:test');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const raiz = path.join(__dirname, '..');
for (const f of fs.readdirSync(raiz).filter((n) => n.endsWith('.js'))) {
  test(`sintaxe de ${f}`, () => { new vm.Script(fs.readFileSync(path.join(raiz, f), 'utf8'), { filename: f }); });
}
