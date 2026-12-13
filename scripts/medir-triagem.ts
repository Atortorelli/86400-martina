// Mede a taxa de acerto da Triagem: regra (v1) x IA.
// Uso: npm run medir:triagem            (só a regra, sem custo)
//      npm run medir:triagem -- --ia    (regra e IA; chama a API do Claude e gera custo)
// Credencial: ant auth login, ou a variável ANTHROPIC_API_KEY.
import { triar } from '../src/core/triagem';
import { CASOS, HOJE_CASOS, acertou } from '../src/ia/casos';
import { MODELO_PADRAO, extratorClaude, triarComIA } from '../src/ia/triagemIA';

const usarIA = process.argv.includes('--ia');

function linha(nome: string, ok: ReturnType<typeof acertou>) {
  const t = ok.destino && ok.responsavel && ok.prazo;
  return `${t ? 'OK ' : 'ERRO'}  ${nome}${t ? '' : `  (destino ${ok.destino ? 'ok' : 'x'}, responsável ${ok.responsavel ? 'ok' : 'x'}, prazo ${ok.prazo ? 'ok' : 'x'})`}`;
}

let okRegra = 0;
let destinoRegra = 0;
console.log('== Regra v1 (sem IA) ==');
for (const c of CASOS) {
  const ok = acertou(c, triar(c.conversa, HOJE_CASOS).valor);
  if (ok.destino && ok.responsavel && ok.prazo) okRegra++;
  if (ok.destino) destinoRegra++;
  console.log(linha(c.nome, ok));
}
console.log(`Acerto da regra: ${okRegra}/${CASOS.length} completos, ${destinoRegra}/${CASOS.length} no destino\n`);

if (usarIA) {
  console.log(`== IA (${MODELO_PADRAO}) ==`);
  const extrator = extratorClaude();
  let okIA = 0;
  let destinoIA = 0;
  for (const c of CASOS) {
    const r = await triarComIA(c.conversa, HOJE_CASOS, extrator);
    const ok = acertou(c, r.sugestao.valor);
    if (ok.destino && ok.responsavel && ok.prazo) okIA++;
    if (ok.destino) destinoIA++;
    console.log(linha(c.nome, ok) + (r.fonte === 'regra' ? `  [caiu na regra: ${r.erro}]` : ''));
  }
  console.log(`Acerto da IA: ${okIA}/${CASOS.length} completos, ${destinoIA}/${CASOS.length} no destino`);
}
