// Ana (nome interno, de Análise): especialista de Prioridades. Nunca fala com o usuário.
// Recebe a entrega da Tri e responde "quanto isso importa e quanto tempo pede?":
// monta a tarefa, decide importância e urgência e sugere o quadrante com o motivo.
// Não escolhe horário: pede à Agenda e devolve tudo para a Martina.
import { montarDia, type DiaMontado } from '../core/agenda';
import { sugerirQuadrante } from '../core/matriz';
import type { Area, Compromisso, Habito, Quadrante, Tarefa } from '../core/tipos';
import type { EntregaTri } from './tri';

/** O que a IA interpreta do texto (título curto, área, duração, se toca meta/cliente/saúde/pessoa prioritária). */
export interface Interpretacao {
  titulo: string;
  area: Area;
  duracaoMin: number;
  importante: boolean;
  motivoImportancia: string;
}

export interface EntregaAna {
  tarefa?: Tarefa;
  quadranteMotivo?: string;
  motivoImportancia?: string;
  /** Horário que a Agenda achou para a tarefa, se coube hoje. */
  bloco?: { inicio: number; fim: number };
  dia?: DiaMontado;
}

export function ana(params: {
  entregaTri: EntregaTri;
  interpretacao: Interpretacao;
  id: string;
  hoje: string;
  // contexto da Agenda
  habitos: Habito[];
  compromissos: Compromisso[];
  tarefas: Tarefa[];
  janelaDoDia: [number, number];
}): EntregaAna {
  const p = params.entregaTri.sugestao.valor;
  // Só vira tarefa o que pede ação do usuário.
  if (p.destino !== 'Pendencias' || p.responsavel !== 'usuario') return {};
  const it = params.interpretacao;
  const q = sugerirQuadrante({ importante: it.importante, prazo: p.prazoCitado }, params.hoje);
  const tarefa: Tarefa = {
    id: params.id,
    titulo: it.titulo,
    area: it.area,
    duracaoMin: it.duracaoMin,
    prazo: p.prazoCitado,
    importante: it.importante,
    quadrante: q.valor as Quadrante,
    origem: { tipo: 'email', ref: params.id },
    adiamentos: 0,
  };
  // Pede à Agenda um horário (Q4 nunca entra sozinho na agenda).
  const dia = montarDia({ habitos: params.habitos, compromissos: params.compromissos, tarefas: [...params.tarefas, tarefa], janelaDoDia: params.janelaDoDia });
  const b = dia.blocos.find((x) => x.refId === tarefa.id);
  return { tarefa, quadranteMotivo: q.motivo, motivoImportancia: it.motivoImportancia, bloco: b ? { inicio: b.inicio, fim: b.fim } : undefined, dia };
}
