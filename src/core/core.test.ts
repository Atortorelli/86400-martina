import { describe, expect, it } from 'vitest';
import { montarDia, remontarComImprevisto } from './agenda';
import { somarDiasUteis } from './datas';
import { linhaDeHistorico, resumoDaSemana, type RegistroBloco } from './equilibrio';
import { propostaDoEmail, respostaAgoraNao } from './martina';
import { mudancasPorPrazo, sugerirQuadrante } from './matriz';
import { dataDeRevisao, periodoPadrao } from './revisao';
import { triar, type ConversaEmail } from './triagem';
import type { Compromisso, Habito, Tarefa } from './tipos';

const SEGUNDA = '2026-12-14';
const tarefa = (p: Partial<Tarefa>): Tarefa => ({ id: 'x', titulo: 'x', area: 'Realizacao', duracaoMin: 60, importante: true, quadrante: 'Q2', adiamentos: 0, ...p });

describe('Matriz do Tempo', () => {
  it('importante com prazo em 3 dias vai para Q1', () => {
    expect(sugerirQuadrante({ importante: true, prazo: '2026-12-17' }, SEGUNDA).valor).toBe('Q1');
  });
  it('importante sem prazo vai para Q2; pouco importante sem prazo, Q4', () => {
    expect(sugerirQuadrante({ importante: true }, SEGUNDA).valor).toBe('Q2');
    expect(sugerirQuadrante({ importante: false }, SEGUNDA).valor).toBe('Q4');
  });
  it('Q3 → Q2 a 7 dias, Q2 → Q1 a 3 dias, Q4 nunca muda', () => {
    const m = mudancasPorPrazo([
      tarefa({ id: 'a', quadrante: 'Q3', importante: false, prazo: '2026-12-21' }),
      tarefa({ id: 'b', quadrante: 'Q2', prazo: '2026-12-17' }),
      tarefa({ id: 'c', quadrante: 'Q4', importante: false, prazo: '2026-12-15' }),
      tarefa({ id: 'd', quadrante: 'Q2', prazo: '2026-12-17', fixadoPeloUsuario: true }),
      tarefa({ id: 'e', quadrante: 'Q3', prazo: '2026-12-16', delegada: true }),
    ], SEGUNDA);
    expect(m.map((x) => [x.tarefaId, x.para])).toEqual([['a', 'Q2'], ['b', 'Q1']]);
  });
});

describe('Períodos de revisão (dias úteis)', () => {
  it('sexta + 1 dia útil = segunda', () => {
    expect(somarDiasUteis('2026-12-11', 1)).toBe('2026-12-14');
  });
  it('Q1 é Imediato, Q3 delegado é Pequeno, Q2 distante é Intermediário', () => {
    expect(periodoPadrao({ quadrante: 'Q1', hoje: SEGUNDA })).toBe('Imediato');
    expect(periodoPadrao({ quadrante: 'Q3', delegada: true, hoje: SEGUNDA })).toBe('Pequeno');
    expect(periodoPadrao({ quadrante: 'Q2', prazo: '2027-01-30', hoje: SEGUNDA })).toBe('Intermediario');
  });
  it('a revisão nunca cai depois do prazo', () => {
    expect(dataDeRevisao('Intermediario', SEGUNDA, '2026-12-16')).toBe('2026-12-15');
  });
});

describe('Agenda: quatro premissas', () => {
  const academia: Habito = { id: 'h1', nome: 'Academia', area: 'Corpo', duracaoMin: 60, janela: [420, 480], tipo: 'fixo', inicioFixo: 420 };
  const leitura: Habito = { id: 'h2', nome: 'Leitura', area: 'Mente', duracaoMin: 30, janela: [1080, 1260], tipo: 'flexivel' };
  const reuniao: Compromisso = { id: 'c1', titulo: 'Reunião de equipe', area: 'Realizacao', inicio: 600, fim: 660, comOutrasPessoas: true };
  const base = {
    habitos: [academia, leitura],
    compromissos: [reuniao],
    tarefas: [
      tarefa({ id: 'q2', titulo: 'Plano 2027', quadrante: 'Q2', duracaoMin: 60, prazo: '2026-12-30' }),
      tarefa({ id: 'q1', titulo: 'Proposta Alfa', quadrante: 'Q1', duracaoMin: 90, prazo: '2026-12-17' }),
      tarefa({ id: 'q4', titulo: 'Fotos antigas', quadrante: 'Q4', importante: false }),
    ],
    janelaDoDia: [420, 1260] as [number, number],
  };

  it('Q1 entra antes de Q2 e Q4 nunca entra sozinho', () => {
    const dia = montarDia(base);
    const ids = dia.blocos.filter((b) => b.origem === 'tarefa').map((b) => b.refId);
    expect(ids).toEqual(['q1', 'q2']);
    expect(dia.blocos.find((b) => b.refId === 'q1')!.inicio).toBe(490); // depois da academia + folga
  });

  it('compromisso sobre hábito fixo vira decisão do usuário', () => {
    const cedo: Compromisso = { ...reuniao, id: 'c2', inicio: 420, fim: 480 };
    const dia = montarDia({ ...base, compromissos: [cedo] });
    expect(dia.conflitos).toHaveLength(1);
    expect(dia.conflitos[0].opcoes).toContain('pular-habito');
  });

  it('imprevisto remonta o dia e o hábito flexível se move dentro da janela', () => {
    const r = remontarComImprevisto(base, { id: 'c3', titulo: 'Cliente urgente', area: 'Realizacao', inicio: 1080, fim: 1140, comOutrasPessoas: true });
    const leituraDepois = r.depois.blocos.find((b) => b.refId === 'h2')!;
    expect(leituraDepois.inicio).toBeGreaterThanOrEqual(1150);
    expect(r.mudou.some((b) => b.refId === 'h2')).toBe(true);
  });
});

describe('Triagem e Martina: o e-mail da Beatriz', () => {
  const conversa: ConversaEmail = {
    assunto: 'Proposta revisada',
    usuario: 'alex@exemplo.com',
    prazoCitado: '2026-12-17',
    resumo: 'A Beatriz, da Construtora Alfa, pede a proposta revisada até quinta (17/12)',
    mensagens: [{ de: 'beatriz@alfa.com', para: ['alex@exemplo.com'], data: SEGUNDA, texto: 'Pode me mandar a proposta revisada até quinta?' }],
  };

  it('pedido com prazo curto vira pendência com revisão Imediata', () => {
    const s = triar(conversa, SEGUNDA);
    expect(s.valor.destino).toBe('Pendencias');
    expect(s.valor.periodo).toBe('Imediato');
    expect(s.valor.revisaoEm).toBe('2026-12-15');
  });

  it('"Recebido, obrigada!" sugere Arquivo', () => {
    const fim = { ...conversa, mensagens: [...conversa.mensagens, { de: 'beatriz@alfa.com', para: ['alex@exemplo.com'], data: SEGUNDA, texto: 'Recebido, obrigada!' }] };
    expect(triar(fim, SEGUNDA).valor.destino).toBe('Arquivo');
  });

  it('a Martina junta tudo numa proposta única', () => {
    const p = propostaDoEmail({ conversa, hoje: SEGUNDA, perfil: 'Parceira', tituloTarefa: 'Revisar proposta Alfa', area: 'Realizacao', duracaoMin: 90, importante: true, habitos: [], compromissos: [], tarefas: [], janelaDoDia: [540, 1080] });
    expect(p.tarefa?.quadrante).toBe('Q1');
    expect(p.bloco).toEqual({ inicio: 540, fim: 630 });
    expect(p.texto).toContain('Q1');
    expect(respostaAgoraNao('Executiva')).toBe('Entendido.');
  });
});

describe('Equilíbrio', () => {
  const regs: RegistroBloco[] = [
    ...[0, 1, 2].map(() => ({ area: 'Corpo' as const, minutos: 60, feito: false, semana: 'W50', habitoId: 'h1' })),
    { area: 'Corpo', minutos: 60, feito: true, semana: 'W51', habitoId: 'h1' },
    { area: 'Corpo', minutos: 60, feito: false, semana: 'W51', habitoId: 'h1' },
  ];
  it('linha de histórico em uma frase, só fatos', () => {
    expect(linhaDeHistorico(regs, 'h1', 'W51', 'W50')).toBe('Na semana passada você fez 0 de 3. Nesta já fez 1 de 2.');
  });
  it('área abaixo de 70% entra em alerta', () => {
    expect(resumoDaSemana(regs, 'W51').find((a) => a.area === 'Corpo')!.alerta).toBe(true);
  });
});
