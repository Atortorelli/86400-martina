// Especialista Triagem com IA.
// O modelo só LÊ a conversa e extrai fatos (situação, resumo, prazo, urgência).
// Quem decide destino, período e data de revisão continuam sendo as regras de src/core,
// para a Martina ficar previsível. Se a IA falhar, recusar ou não houver credencial,
// cai na regra determinística (triar) sem o usuário perceber.
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import type { ConversaEmail } from '../core/triagem';
import { tri, type Extracao as ExtracaoTri, type Extrator } from '../agentes/tri';
export type { Extrator };

export const MODELO_PADRAO = (typeof process !== 'undefined' ? process.env.MARTINA_MODELO_TRIAGEM : undefined) ?? 'claude-opus-5-5';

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
// O esquema e o tipo da Tri precisam ser iguais.
const _mesmoFormato: ExtracaoTri = {} as Extracao;
void _mesmoFormato;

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

/** Compatível com a versão anterior: a Tri com o extrator escolhido. */
export const triarComIA = (c: ConversaEmail, hoje: string, extrator: Extrator) => tri(c, hoje, extrator);
