// Utilitários de data em dias corridos e úteis (sem feriados na v1).

const DIA = 86_400_000;

export function paraData(iso: string): Date {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

export function paraIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function diasEntre(deIso: string, ateIso: string): number {
  return Math.round((paraData(ateIso).getTime() - paraData(deIso).getTime()) / DIA);
}

export function ehDiaUtil(iso: string): boolean {
  const dow = paraData(iso).getUTCDay();
  return dow !== 0 && dow !== 6;
}

export function somarDias(iso: string, n: number): string {
  return paraIso(new Date(paraData(iso).getTime() + n * DIA));
}

/** Soma n dias úteis. Com n = 0, devolve o próprio dia se útil, senão o próximo útil. */
export function somarDiasUteis(iso: string, n: number): string {
  let atual = iso;
  while (!ehDiaUtil(atual)) atual = somarDias(atual, 1);
  let restam = n;
  while (restam > 0) {
    atual = somarDias(atual, 1);
    if (ehDiaUtil(atual)) restam--;
  }
  return atual;
}

/** Dia útil anterior (estritamente antes). */
export function diaUtilAnterior(iso: string): string {
  let atual = somarDias(iso, -1);
  while (!ehDiaUtil(atual)) atual = somarDias(atual, -1);
  return atual;
}

export function hhmm(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
}
