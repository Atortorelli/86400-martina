// Especialista Agenda: monta o dia pelas quatro premissas.
// 1. Hábitos recorrentes  2. Compromissos  3. Tarefas  4. Imprevistos (remontam tudo)
import type { Bloco, Compromisso, Habito, Tarefa } from './tipos';

export const FOLGA_MIN = 10; // suposição da spec: folga entre blocos

export interface ConflitoHabitoFixo {
  habito: Habito;
  compromisso: Compromisso;
  /** A decisão é do usuário; a Martina só mostra as opções e o efeito no Equilíbrio. */
  opcoes: ['manter-habito', 'recolocar-habito', 'pular-habito'];
}

export interface DiaMontado {
  blocos: Bloco[];
  naoCoube: Tarefa[];
  conflitos: ConflitoHabitoFixo[];
  minutosLivres: number;
}

interface Intervalo { inicio: number; fim: number }

const sobrepoe = (a: Intervalo, b: Intervalo) => a.inicio < b.fim && b.inicio < a.fim;

function encaixar(ocupado: Intervalo[], duracao: number, janela: [number, number]): number | undefined {
  const ordenado = [...ocupado].sort((a, b) => a.inicio - b.inicio);
  let cursor = janela[0];
  for (const o of ordenado) {
    if (o.fim + FOLGA_MIN <= cursor) continue;
    if (o.inicio - FOLGA_MIN >= cursor + duracao && cursor + duracao <= janela[1]) return cursor;
    cursor = Math.max(cursor, o.fim + FOLGA_MIN);
  }
  return cursor + duracao <= janela[1] ? cursor : undefined;
}

const ORDEM_Q: Record<string, number> = { Q1: 0, Q2: 1, Q3: 2 };

export function montarDia(params: {
  habitos: Habito[];
  compromissos: Compromisso[];
  tarefas: Tarefa[];
  janelaDoDia: [number, number]; // ex.: 7h–20h = [420, 1200]
  /** Hábitos que o usuário decidiu pular hoje. */
  habitosPulados?: string[];
}): DiaMontado {
  const { habitos, compromissos, tarefas, janelaDoDia } = params;
  const pulados = new Set(params.habitosPulados ?? []);
  const blocos: Bloco[] = [];
  const conflitos: ConflitoHabitoFixo[] = [];
  const ocupado = () => blocos.map((b) => ({ inicio: b.inicio, fim: b.fim }));

  // 1. Hábitos fixos: a base da semana.
  const fixos = habitos.filter((h) => h.tipo === 'fixo' && !pulados.has(h.id));
  // 2. Compromissos: hora marcada, não se movem.
  for (const c of compromissos) {
    blocos.push({ inicio: c.inicio, fim: c.fim, titulo: c.titulo, area: c.area, origem: 'compromisso', refId: c.id });
  }
  for (const h of fixos) {
    const inicio = h.inicioFixo ?? h.janela[0];
    const intervalo = { inicio, fim: inicio + h.duracaoMin };
    const choque = compromissos.find((c) => sobrepoe(c, intervalo));
    if (choque) {
      conflitos.push({ habito: h, compromisso: choque, opcoes: ['manter-habito', 'recolocar-habito', 'pular-habito'] });
      continue; // fica fora até o usuário decidir
    }
    blocos.push({ ...intervalo, titulo: h.nome, area: h.area, origem: 'habito', refId: h.id });
  }

  // Hábitos flexíveis: dentro da janela de cada um, contornando compromissos.
  for (const h of habitos.filter((x) => x.tipo === 'flexivel' && !pulados.has(x.id))) {
    const inicio = encaixar(ocupado(), h.duracaoMin, h.janela);
    if (inicio !== undefined) blocos.push({ inicio, fim: inicio + h.duracaoMin, titulo: h.nome, area: h.area, origem: 'habito', refId: h.id });
  }

  // 3. Tarefas: Q1 → Q2 → Q3 não delegada, prazo mais curto primeiro. Q4 nunca entra sozinho.
  const naoCoube: Tarefa[] = [];
  const candidatas = tarefas
    .filter((t) => t.quadrante !== 'Q4' && !(t.quadrante === 'Q3' && t.delegada))
    .sort((a, b) => ORDEM_Q[a.quadrante] - ORDEM_Q[b.quadrante] || (a.prazo ?? '9999').localeCompare(b.prazo ?? '9999'));
  for (const t of candidatas) {
    const inicio = encaixar(ocupado(), t.duracaoMin, janelaDoDia);
    if (inicio === undefined) naoCoube.push(t);
    else blocos.push({ inicio, fim: inicio + t.duracaoMin, titulo: t.titulo, area: t.area, origem: 'tarefa', refId: t.id });
  }

  blocos.sort((a, b) => a.inicio - b.inicio);
  const usados = blocos.reduce((s, b) => s + (b.fim - b.inicio), 0);
  return { blocos, naoCoube, conflitos, minutosLivres: Math.max(janelaDoDia[1] - janelaDoDia[0] - usados, 0) };
}

/** 4. Imprevisto: entra como compromisso e o dia é remontado na mesma ordem. */
export function remontarComImprevisto(
  params: Parameters<typeof montarDia>[0],
  imprevisto: Compromisso,
): { antes: DiaMontado; depois: DiaMontado; mudou: Bloco[] } {
  const antes = montarDia(params);
  const semAntigo = params.compromissos.filter((c) => c.id !== imprevisto.id);
  const depois = montarDia({ ...params, compromissos: [...semAntigo, imprevisto] });
  const chave = (b: Bloco) => `${b.refId}@${b.inicio}`;
  const anteriores = new Set(antes.blocos.map(chave));
  return { antes, depois, mudou: depois.blocos.filter((b) => !anteriores.has(chave(b))) };
}
