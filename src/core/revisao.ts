// Períodos de revisão (Imediato 24 h, Pequeno 48 h, Intermediário 72 h), em dias úteis.
import { diaUtilAnterior, diasEntre, somarDiasUteis } from './datas';
import type { PeriodoRevisao, Quadrante } from './tipos';

export const DIAS_POR_PERIODO: Record<PeriodoRevisao, number> = {
  Imediato: 1,
  Pequeno: 2,
  Intermediario: 3,
};

export function periodoPadrao(ctx: {
  quadrante?: Quadrante;
  prazo?: string;
  hoje: string;
  delegada?: boolean;
  pedidoUrgente?: boolean; // "hoje", "urgente", "amanhã"
}): PeriodoRevisao {
  const dias = ctx.prazo ? diasEntre(ctx.hoje, ctx.prazo) : undefined;
  if (ctx.pedidoUrgente || ctx.quadrante === 'Q1' || (dias !== undefined && dias <= 3)) return 'Imediato';
  if (ctx.delegada || ctx.quadrante === 'Q3') return 'Pequeno';
  if (ctx.quadrante === 'Q2' && dias !== undefined && dias <= 7) return 'Pequeno';
  if (ctx.quadrante === 'Q2') return 'Intermediario';
  return 'Pequeno'; // padrão da Triagem
}

/** Data de revisão: soma dias úteis e nunca passa do prazo (antecipa para o dia útil anterior). */
export function dataDeRevisao(periodo: PeriodoRevisao, aPartirDe: string, prazo?: string): string {
  const revisao = somarDiasUteis(aPartirDe, DIAS_POR_PERIODO[periodo]);
  if (prazo && revisao >= prazo) {
    const antes = diaUtilAnterior(prazo);
    return antes > aPartirDe ? antes : aPartirDe;
  }
  return revisao;
}
