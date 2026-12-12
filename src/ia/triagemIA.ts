// Especialista Triagem com IA.
// O modelo só LÊ a conversa e extrai fatos (situação, resumo, prazo, urgência).
// Quem decide destino, período e data de revisão continuam sendo as regras de src/core,
// para a Martina ficar previsível. Se a IA falhar, recusar ou não houver credencial,
// cai na regra determinística (triar) sem o usuário perceber.
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { dataDeRevisao, periodoPadrao } from '../core/revisao';
import { triar, type ConversaEmail } from '../core/triagem';
import type { Pendencia, Sugestao } from '../core/tipos';

export const MODELO_PADRAO = process.env.MARTINA_MODELO_TRIAGEM ?? 'claude-opus-5-5';

export const Extracao = z.object({
  situacao: z
    .enum(['pedido_para_usuario', 'aguardando_outro', 'encerrado', 'informativo'])
    .describe('pedido_para_usuario: alguém espera uma ação do usuário. aguardando_outro: o usuário pediu algo e espera retorno. encerrado: o assunto terminou. informativo: não há ação para ninguém.'),
  resumo: z.string().describe('Uma frase em português: quem, o quê e até quando.'),
  prazo: z.string().nullable().describe('Prazo citado no formato AAAA-MM-DD, ou null se não houver.'),
  urgente: z.boolean().describe('true se o pedido é para hoje, amanhã ou marcado como urgente.'),
  responsavel: z.string().describe('"usuario" se a próxima ação é do usuário; senão o e-mail de quem deve responder.'),
});
export type Extracao = z.infer<typeof Extracao>;

const SISTEMA = `Você é a Triagem, especialista que lê e-mails para a Martina, assistente do app 86400.
Leia a conversa inteira e use a última mensagem como referência do estado atual.
Extraia apenas fatos que estão no texto. Não invente prazos: converta datas relativas ("quinta", "amanhã") usando a data de hoje informada.
Escreva o resumo em uma frase, em português, sem opinião.`;

export function montarPedido(c: ConversaEmail, hoje: string): string {
  const msgs = c.mensagens
    .map((m, i) => `#${i + 1} ${m.data} de ${m.de} para ${m.para.join(', ')}:\n${m.texto}`)
    .join('\n\n');
  return `Hoje: ${hoje} (${new Date(hoje + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long' })})\nUsuário: ${c.usuario}\nAssunto: ${c.assunto}\n\n${msgs}`;
}

/** Converte a extração do modelo em sugestão, usando as mesmas regras de revisão da v1. */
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

export type Extrator = (c: ConversaEmail, hoje: string) => Promise<Extracao | null>;

/** Extrator real, pela API do Claude. Retorna null em recusa ou resposta inválida. */
export function extratorClaude(cliente = new Anthropic(), modelo = MODELO_PADRAO): Extrator {
  return async (c, hoje) => {
    const r = await cliente.messages.parse({
      model: modelo,
      max_tokens: 2000,
      system: SISTEMA,
      messages: [{ role: 'user', content: montarPedido(c, hoje) }],
      output_config: { effort: 'low', format: zodOutputFormat(Extracao) },
    });
    if (r.stop_reason === 'refusal') return null;
    return r.parsed_output ?? null;
  };
}

export interface ResultadoTriagem {
  sugestao: Sugestao<Pendencia>;
  fonte: 'ia' | 'regra';
  erro?: string;
}

export async function triarComIA(c: ConversaEmail, hoje: string, extrator: Extrator): Promise<ResultadoTriagem> {
  try {
    const e = await extrator(c, hoje);
    if (e) return { sugestao: sugestaoDaExtracao(e, c, hoje), fonte: 'ia' };
    return { sugestao: triar(c, hoje), fonte: 'regra', erro: 'IA sem resposta válida' };
  } catch (err) {
    return { sugestao: triar(c, hoje), fonte: 'regra', erro: err instanceof Error ? err.message : String(err) };
  }
}
