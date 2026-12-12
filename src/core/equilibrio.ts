// Especialista Equilíbrio: planejado × realizado nas cinco áreas e linha de histórico.
import { AREAS, type Area } from './tipos';

export interface RegistroBloco {
  area: Area;
  minutos: number;
  feito: boolean;
  semana: string; // ex.: '2026-W51'
  habitoId?: string;
}

export interface ResumoArea {
  area: Area;
  planejadoMin: number;
  realizadoMin: number;
  pct: number;
  alerta: boolean;
}

export const LIMIAR_ALERTA = 0.7; // suposição da spec: abaixo de 70%

export function resumoDaSemana(registros: RegistroBloco[], semana: string): ResumoArea[] {
  return AREAS.map((area) => {
    const daArea = registros.filter((r) => r.area === area && r.semana === semana);
    const planejadoMin = daArea.reduce((s, r) => s + r.minutos, 0);
    const realizadoMin = daArea.filter((r) => r.feito).reduce((s, r) => s + r.minutos, 0);
    const pct = planejadoMin === 0 ? 1 : realizadoMin / planejadoMin;
    return { area, planejadoMin, realizadoMin, pct, alerta: planejadoMin > 0 && pct < LIMIAR_ALERTA };
  });
}

/** Uma linha, só fatos, semana anterior e atual. Ex.: "Na semana passada você fez 0 de 3, e nesta já fez 1." */
export function linhaDeHistorico(registros: RegistroBloco[], habitoId: string, semanaAtual: string, semanaAnterior: string): string {
  const conta = (s: string) => {
    const r = registros.filter((x) => x.habitoId === habitoId && x.semana === s);
    return { feitos: r.filter((x) => x.feito).length, total: r.length };
  };
  const a = conta(semanaAnterior);
  const b = conta(semanaAtual);
  const passada = a.total === 0 ? '' : a.feitos === a.total ? `Na semana passada você fez todas (${a.total}).` : `Na semana passada você fez ${a.feitos} de ${a.total}.`;
  const atual = b.total === 0 ? '' : ` Nesta já fez ${b.feitos} de ${b.total}.`;
  return (passada + atual).trim();
}
