// Martina, a coordenadora: junta o trabalho dos especialistas numa proposta única
// e fala no perfil escolhido. Ela informa e oferece opções; quem decide é o usuário.
import { montarDia, type DiaMontado } from './agenda';
import { hhmm } from './datas';
import { sugerirQuadrante } from './matriz';
import { triar, type ConversaEmail } from './triagem';
import type { Area, Compromisso, Habito, Pendencia, Quadrante, Tarefa } from './tipos';

export type Perfil = 'Executiva' | 'Parceira' | 'Leve';

export interface Proposta {
  texto: string;
  pendencia: Pendencia;
  tarefa?: Tarefa;
  quadranteMotivo?: string;
  bloco?: { inicio: number; fim: number };
  dia?: DiaMontado;
  botoes: string[];
}

function frase(perfil: Perfil, f: { formal: string; informal: string; leve: string }): string {
  return perfil === 'Executiva' ? f.formal : perfil === 'Parceira' ? f.informal : f.leve;
}

export function propostaDoEmail(params: {
  conversa: ConversaEmail;
  hoje: string;
  perfil: Perfil;
  tituloTarefa: string;
  area: Area;
  duracaoMin: number;
  importante: boolean;
  habitos: Habito[];
  compromissos: Compromisso[];
  tarefas: Tarefa[];
  janelaDoDia: [number, number];
}): Proposta {
  const { perfil } = params;
  const triagem = triar(params.conversa, params.hoje);
  const p = triagem.valor;

  if (p.destino !== 'Pendencias' || p.responsavel !== 'usuario') {
    return {
      texto: `${p.resumo}. ${triagem.motivo} Sugiro ${p.destino === 'Arquivo' ? 'Arquivo' : p.destino === 'Pendencias' ? `Pendências, aguardando ${p.responsavel}` : 'manter na Caixa de Entrada'}.`,
      pendencia: p,
      botoes: ['Confirmar', 'Ajustar'],
    };
  }

  const q = sugerirQuadrante({ importante: params.importante, prazo: p.prazoCitado }, params.hoje);
  const tarefa: Tarefa = {
    id: `t-${params.conversa.assunto}`,
    titulo: params.tituloTarefa,
    area: params.area,
    duracaoMin: params.duracaoMin,
    prazo: p.prazoCitado,
    importante: params.importante,
    quadrante: q.valor as Quadrante,
    origem: { tipo: 'email', ref: params.conversa.assunto },
    adiamentos: 0,
  };
  const dia = montarDia({ habitos: params.habitos, compromissos: params.compromissos, tarefas: [...params.tarefas, tarefa], janelaDoDia: params.janelaDoDia });
  const b = dia.blocos.find((x) => x.refId === tarefa.id);
  const quando = b ? `${hhmm(b.inicio)} às ${hhmm(b.fim)}` : undefined;

  const texto = frase(perfil, {
    formal: `${p.resumo}. Sugiro registrar como pendência, criar a tarefa no ${q.valor} (${q.motivo.toLowerCase()})${quando ? ` e reservar ${quando} na agenda` : ''}. Revisão em ${p.revisaoEm}.`,
    informal: `${p.resumo}. Sugiro pendência, tarefa no ${q.valor} (${q.motivo.toLowerCase()})${quando ? ` e bloco das ${quando}` : ''}. Reviso com você em ${p.revisaoEm}.`,
    leve: `${p.resumo}. Plano: pendência anotada, tarefa no ${q.valor} (${q.motivo.toLowerCase()})${quando ? ` e um bloco das ${quando} só para isso` : ''}. Volto no assunto em ${p.revisaoEm}.`,
  });
  return { texto, pendencia: p, tarefa, quadranteMotivo: q.motivo, bloco: b ? { inicio: b.inicio, fim: b.fim } : undefined, dia, botoes: ['Confirmar', 'Ajustar'] };
}

/** Resposta ao "Agora não": encerra o assunto pela semana, sem insistir. */
export function respostaAgoraNao(perfil: Perfil): string {
  return frase(perfil, { formal: 'Entendido.', informal: 'Beleza!', leve: 'Combinado, fica para outra hora.' });
}
