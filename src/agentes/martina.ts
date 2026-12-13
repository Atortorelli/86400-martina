// Martina: a única voz para o usuário. Junta a entrega da Tri e da Ana numa proposta
// única, no tom escolhido, e diz o que acontece se o usuário aceitar.
import { hhmm } from '../core/datas';
import type { Perfil } from '../core/martina';
import type { EntregaAna } from './ana';
import type { EntregaTri } from './tri';

export type Acao =
  | { tipo: 'tarefa' }            // vira tarefa no Prioriza e, se couber, bloco na agenda
  | { tipo: 'aguardar'; quem: string; revisaoEm: string } // vai para "Aguardando retorno"
  | { tipo: 'arquivar' }          // a Tri arquiva, com Desfazer
  | { tipo: 'manter' };           // fica na Caixa de Entrada

export interface Proposta {
  tag: string;      // etiqueta discreta das funções que trabalharam
  alerta: string;   // o que chegou, em uma frase
  recomendacao: string;
  acao: Acao;
  aceitar: string;  // rótulo do botão principal
}

const f = (p: Perfil, formal: string, informal: string, leve: string) => (p === 'Executiva' ? formal : p === 'Parceira' ? informal : leve);
const dataBr = (iso?: string) => (iso ? iso.split('-').reverse().slice(0, 2).join('/') : '');
const nome = (email: string) => email.split('@')[0].replace(/^./, (c) => c.toUpperCase());

export function propor(perfil: Perfil, t: EntregaTri, a: EntregaAna): Proposta {
  const p = t.sugestao.valor;
  if (p.destino === 'Arquivo') {
    return { tag: 'Triagem', alerta: p.resumo, recomendacao: f(perfil, `${t.sugestao.motivo} Recomendo arquivar.`, `${t.sugestao.motivo} Sugiro arquivar.`, `${t.sugestao.motivo} Pode ir para o arquivo?`), acao: { tipo: 'arquivar' }, aceitar: 'Arquivar' };
  }
  if (p.destino === 'Pendencias' && p.responsavel !== 'usuario') {
    const quem = nome(p.responsavel);
    return { tag: 'Triagem', alerta: p.resumo, recomendacao: f(perfil, `Você aguarda retorno de ${quem}. Recomendo acompanhar e revisar em ${dataBr(p.revisaoEm)}.`, `Você está esperando ${quem}. Fica em Aguardando retorno e eu reviso dia ${dataBr(p.revisaoEm)}.`, `A bola está com ${quem}. Eu fico de olho e volto no assunto dia ${dataBr(p.revisaoEm)}.`), acao: { tipo: 'aguardar', quem, revisaoEm: p.revisaoEm ?? '' }, aceitar: 'Acompanhar' };
  }
  if (a.tarefa) {
    const q = a.tarefa.quadrante;
    const h = a.bloco ? hhmm(a.bloco.inicio) : '';
    const dur = a.tarefa.duracaoMin >= 60 ? `${a.tarefa.duracaoMin / 60} h`.replace('.', ',') : `${a.tarefa.duracaoMin} min`;
    const onde = q === 'Q4' ? 'sem horário na agenda (é Q4: vale manter?)' : a.bloco ? `${dur} hoje às ${h}` : `${dur}, sem espaço hoje`;
    return {
      tag: 'Triagem · Prioridades',
      alerta: p.resumo,
      recomendacao: f(perfil,
        `Recomendo ${q} (${a.quadranteMotivo?.toLowerCase().replace(/\.$/, '')}) e ${onde}. Revisão em ${dataBr(p.revisaoEm)}.`,
        `Sugiro ${q} (${a.quadranteMotivo?.toLowerCase().replace(/\.$/, '')}) e ${onde}. Reviso com você dia ${dataBr(p.revisaoEm)}.`,
        `Plano: ${q} (${a.quadranteMotivo?.toLowerCase().replace(/\.$/, '')}) e ${onde}. Volto no assunto dia ${dataBr(p.revisaoEm)}.`),
      acao: { tipo: 'tarefa' },
      aceitar: 'Aceitar',
    };
  }
  return { tag: 'Triagem', alerta: p.resumo, recomendacao: 'Ainda não dá para saber se há ação. Fica na Caixa de Entrada.', acao: { tipo: 'manter' }, aceitar: 'Ok' };
}
