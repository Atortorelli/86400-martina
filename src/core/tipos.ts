// Tipos de domínio do 86400. Datas são strings ISO (AAAA-MM-DD ou AAAA-MM-DDTHH:mm).

export type Area = 'Corpo' | 'Mente' | 'Espirito' | 'Relacionamentos' | 'Realizacao';
export const AREAS: Area[] = ['Corpo', 'Mente', 'Espirito', 'Relacionamentos', 'Realizacao'];

export type Quadrante = 'Q1' | 'Q2' | 'Q3' | 'Q4';

/** Períodos de revisão definidos pelo Alex, contados em dias úteis. */
export type PeriodoRevisao = 'Imediato' | 'Pequeno' | 'Intermediario';

export interface Tarefa {
  id: string;
  titulo: string;
  area: Area;
  duracaoMin: number;
  prazo?: string; // AAAA-MM-DD
  importante: boolean;
  quadrante: Quadrante;
  fixadoPeloUsuario?: boolean; // cadeado: a mudança automática não mexe
  delegada?: boolean;
  dependeDeTerceiro?: string; // nome de quem o usuário espera
  origem?: { tipo: 'email' | 'whatsapp' | 'voz' | 'manual'; ref?: string };
  adiamentos: number;
}

export interface Habito {
  id: string;
  nome: string;
  area: Area;
  duracaoMin: number;
  /** Janela em minutos desde 00:00, ex.: 18h–20h = [1080, 1200]. */
  janela: [number, number];
  tipo: 'fixo' | 'flexivel';
  /** Para hábitos fixos: início exato em minutos. */
  inicioFixo?: number;
}

export interface Compromisso {
  id: string;
  titulo: string;
  area: Area;
  inicio: number; // minutos desde 00:00
  fim: number;
  comOutrasPessoas: boolean;
}

export interface Bloco {
  inicio: number;
  fim: number;
  titulo: string;
  area: Area;
  origem: 'habito' | 'compromisso' | 'tarefa';
  refId: string;
}

export interface Acompanhamento {
  id: string;
  tarefaId: string;
  aguardando: string;
  periodo: PeriodoRevisao;
  revisaoEm: string; // AAAA-MM-DD
}

export interface Pendencia {
  resumo: string;
  proximoPasso: string;
  responsavel: 'usuario' | string;
  destino: 'CaixaDeEntrada' | 'Pendencias' | 'Arquivo';
  periodo?: PeriodoRevisao;
  revisaoEm?: string;
  prazoCitado?: string;
}

/** Toda sugestão de especialista traz o motivo em uma linha. */
export interface Sugestao<T> {
  valor: T;
  motivo: string;
  especialista: 'Triagem' | 'Prioridades' | 'Agenda' | 'Acompanhamentos' | 'Equilibrio';
}
