// Especialista Prioridades: quadrante sugerido e mudança automática por prazo.
import { diasEntre } from './datas';
import type { Quadrante, Sugestao, Tarefa } from './tipos';

/** Prazo em até 3 dias conta como urgente. */
export const LIMITE_URGENTE_DIAS = 3;
/** Regras do Alex: Q3 → Q2 a 7 dias; Q2 → Q1 a 3 dias; Q4 sem mudança automática. */
export const Q3_PARA_Q2_DIAS = 7;
export const Q2_PARA_Q1_DIAS = 3;

export function sugerirQuadrante(
  t: Pick<Tarefa, 'importante' | 'prazo'> & { alguemCobrando?: boolean },
  hoje: string,
): Sugestao<Quadrante> {
  const dias = t.prazo ? diasEntre(hoje, t.prazo) : undefined;
  const urgente = (dias !== undefined && dias <= LIMITE_URGENTE_DIAS) || !!t.alguemCobrando;
  const prazoTxt = dias === undefined ? 'sem prazo' : dias <= 0 ? 'vence hoje ou já venceu' : `vence em ${dias} dia${dias === 1 ? '' : 's'}`;

  if (t.importante && urgente) return { valor: 'Q1', motivo: `Importante e ${prazoTxt}.`, especialista: 'Prioridades' };
  if (t.importante) return { valor: 'Q2', motivo: `Importante, ${prazoTxt}: vale reservar tempo.`, especialista: 'Prioridades' };
  if (urgente) return { valor: 'Q3', motivo: `Pouco importante e ${prazoTxt}: outra pessoa pode assumir?`, especialista: 'Prioridades' };
  return { valor: 'Q4', motivo: `Pouco importante e ${prazoTxt}: vale manter?`, especialista: 'Prioridades' };
}

export interface MudancaQuadrante {
  tarefaId: string;
  de: Quadrante;
  para: Quadrante;
  motivo: string;
}

/** Verificação diária. Devolve as mudanças; quem aplica é a Martina, com Desfazer. */
export function mudancasPorPrazo(tarefas: Tarefa[], hoje: string): MudancaQuadrante[] {
  const mudancas: MudancaQuadrante[] = [];
  for (const t of tarefas) {
    if (!t.prazo || t.fixadoPeloUsuario) continue;
    const dias = diasEntre(hoje, t.prazo);
    let para: Quadrante | undefined;
    if (t.quadrante === 'Q3' && !t.delegada && dias <= Q3_PARA_Q2_DIAS) para = dias <= Q2_PARA_Q1_DIAS ? 'Q1' : 'Q2';
    else if (t.quadrante === 'Q2' && dias <= Q2_PARA_Q1_DIAS) para = 'Q1';
    if (para) mudancas.push({ tarefaId: t.id, de: t.quadrante, para, motivo: `Faltam ${Math.max(dias, 0)} dias para o prazo.` });
  }
  return mudancas;
}

/** Detector de adiamento: na terceira vez, sugerir dividir, delegar ou arquivar. */
export function precisaRevisarPorAdiamento(t: Tarefa): boolean {
  return t.adiamentos >= 3;
}
