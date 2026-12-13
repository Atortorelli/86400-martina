import { describe, expect, it } from 'vitest';
import { CASOS, HOJE_CASOS } from './casos';
import { montarPedido, triarComIA, type Extrator } from './triagemIA';

const ana = CASOS[0].conversa;

describe('Triagem com IA', () => {
  it('pedido para o usuário vira Pendência com revisão antes do prazo', async () => {
    const fake: Extrator = async () => ({ situacao: 'pedido_para_usuario', resumo: 'Beatriz pede a proposta até quinta', prazo: '2026-12-17', urgente: false, responsavel: 'usuario' });
    const r = await triarComIA(ana, HOJE_CASOS, fake);
    expect(r.fonte).toBe('ia');
    expect(r.sugestao.valor).toMatchObject({ destino: 'Pendencias', responsavel: 'usuario', periodo: 'Imediato', revisaoEm: '2026-12-15', prazoCitado: '2026-12-17' });
  });

  it('informativo vai para o Arquivo', async () => {
    const fake: Extrator = async () => ({ situacao: 'informativo', resumo: 'Relatório semanal', prazo: null, urgente: false, responsavel: 'usuario' });
    expect((await triarComIA(ana, HOJE_CASOS, fake)).sugestao.valor.destino).toBe('Arquivo');
  });

  it('aguardando outro fica com o outro como responsável', async () => {
    const fake: Extrator = async () => ({ situacao: 'aguardando_outro', resumo: 'Orçamento do João', prazo: '2026-12-16', urgente: false, responsavel: 'joao@forn.com' });
    expect((await triarComIA(ana, HOJE_CASOS, fake)).sugestao.valor).toMatchObject({ destino: 'Pendencias', responsavel: 'joao@forn.com' });
  });

  it('erro ou recusa da IA cai na regra sem quebrar', async () => {
    const quebra: Extrator = async () => { throw new Error('sem credencial'); };
    const r1 = await triarComIA(ana, HOJE_CASOS, quebra);
    expect(r1.fonte).toBe('regra');
    expect(r1.sugestao.valor.destino).toBe('Pendencias');
    const recusa: Extrator = async () => null;
    expect((await triarComIA(ana, HOJE_CASOS, recusa)).fonte).toBe('regra');
  });

  it('o pedido ao modelo traz a data de hoje e a conversa', () => {
    const p = montarPedido(ana, HOJE_CASOS);
    expect(p).toContain('Hoje: 2026-12-14');
    expect(p).toContain('proposta revisada');
  });
});
