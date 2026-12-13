import { describe, expect, it } from 'vitest';
import { HABITOS, JANELA, REUNIAO, TAREFAS } from '../dados';
import { ana } from './ana';
import { CAIXA, extratorSimulado } from './caixa';
import { propor } from './martina';
import { tri } from './tri';

const HOJE = '2026-12-14';
async function fluxo(id: string) {
  const e = CAIXA.find((x) => x.id === id)!;
  const t = await tri(e.conversa, HOJE, extratorSimulado);
  const a = ana({ entregaTri: t, interpretacao: e.interpretacao, id: `t-${id}`, hoje: HOJE, habitos: HABITOS, compromissos: [REUNIAO], tarefas: TAREFAS, janelaDoDia: JANELA });
  return { t, a, p: propor('Parceira', t, a) };
}

describe('Tri → Ana → Martina', () => {
  it('pedido de cliente com prazo em 3 dias vira Q1 com horário hoje', async () => {
    const { t, a, p } = await fluxo('beatriz');
    expect(t.fonte).toBe('ia');
    expect(a.tarefa?.quadrante).toBe('Q1');
    expect(a.bloco).toBeDefined();
    expect(p.acao.tipo).toBe('tarefa');
    expect(p.tag).toBe('Triagem · Prioridades');
  });
  it('informativo: a Ana não cria tarefa e a Martina sugere arquivar', async () => {
    const { a, p } = await fluxo('relatorio');
    expect(a.tarefa).toBeUndefined();
    expect(p.acao.tipo).toBe('arquivar');
  });
  it('quando o usuário espera alguém, vai para Aguardando retorno', async () => {
    const { p } = await fluxo('joao');
    expect(p.acao).toMatchObject({ tipo: 'aguardar', quem: 'Joao' });
  });
  it('pouco importante e sem urgência vira Q4, sem horário na agenda', async () => {
    const { a, p } = await fluxo('workshop');
    expect(a.tarefa?.quadrante).toBe('Q4');
    expect(a.bloco).toBeUndefined();
    expect(p.recomendacao).toContain('vale manter');
  });
  it('sem IA, a Tri usa a regra v1', async () => {
    const t = await tri(CAIXA[0].conversa, HOJE);
    expect(t.fonte).toBe('regra');
  });
});
