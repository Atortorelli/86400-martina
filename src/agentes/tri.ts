// Tri (nome interno): especialista de Triagem. Nunca fala com o usuário.
// Lê a conversa, extrai os fatos (pela IA ou pela regra v1) e entrega à Martina
// o destino sugerido, o responsável, o prazo e a data de revisão.
import { dataDeRevisao, periodoPadrao } from '../core/revisao';
import { triar, type ConversaEmail } from '../core/triagem';
import type { Pendencia, Sugestao } from '../core/tipos';

export type Situacao = 'pedido_para_usuario' | 'aguardando_outro' | 'encerrado' | 'informativo';

/** O que o modelo de IA extrai da conversa. Só fatos; as regras decidem o resto. */
export interface Extracao {
  situacao: Situacao;
  resumo: string;
  prazo: string | null;
  urgente: boolean;
  responsavel: string; // "usuario" ou o e-mail de quem deve agir
}

export type Extrator = (c: ConversaEmail, hoje: string) => Promise<Extracao | null>;

export interface EntregaTri {
  sugestao: Sugestao<Pendencia>;
  fonte: 'ia' | 'regra';
  erro?: string;
}

/** Converte a extração em sugestão usando as regras de revisão do 86400. */
export function sugestaoDaExtracao(e: Extracao, c: ConversaEmail, hoje: string): Sugestao<Pendencia> {
  const prazo = e.prazo ?? undefined;
  if (e.situacao === 'encerrado' || e.situacao === 'informativo') {
    return { valor: { resumo: e.resumo, proximoPasso: 'Nada pendente.', responsavel: 'usuario', destino: 'Arquivo' }, motivo: e.situacao === 'encerrado' ? 'A conversa encerra o assunto.' : 'É só informativo, sem ação.', especialista: 'Triagem' };
  }
  if (e.situacao === 'pedido_para_usuario') {
    const periodo = periodoPadrao({ hoje, prazo, pedidoUrgente: e.urgente });
    return { valor: { resumo: e.resumo, proximoPasso: 'Responder ao pedido.', responsavel: 'usuario', destino: 'Pendencias', periodo, revisaoEm: dataDeRevisao(periodo, hoje, prazo), prazoCitado: prazo }, motivo: prazo ? `Há um pedido para você com prazo em ${prazo}.` : 'Há um pedido para você.', especialista: 'Triagem' };
  }
  const outro = e.responsavel !== 'usuario' ? e.responsavel : (c.mensagens.at(-1)?.para[0] ?? 'destinatário');
  const periodo = periodoPadrao({ hoje, prazo, delegada: true });
  return { valor: { resumo: e.resumo, proximoPasso: `Aguardar retorno de ${outro}.`, responsavel: outro, destino: 'Pendencias', periodo, revisaoEm: dataDeRevisao(periodo, hoje, prazo), prazoCitado: prazo }, motivo: `Você pediu algo e aguarda retorno de ${outro}.`, especialista: 'Triagem' };
}

/** A Tri trabalha: tenta a IA e, se falhar, usa a regra v1 sem o usuário perceber. */
export async function tri(c: ConversaEmail, hoje: string, extrator?: Extrator): Promise<EntregaTri> {
  if (!extrator) return { sugestao: triar(c, hoje), fonte: 'regra' };
  try {
    const e = await extrator(c, hoje);
    if (e) return { sugestao: sugestaoDaExtracao(e, c, hoje), fonte: 'ia' };
    return { sugestao: triar(c, hoje), fonte: 'regra', erro: 'IA sem resposta válida' };
  } catch (err) {
    return { sugestao: triar(c, hoje), fonte: 'regra', erro: err instanceof Error ? err.message : String(err) };
  }
}
