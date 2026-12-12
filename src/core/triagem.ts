// Especialista Triagem — regra inicial (v1), sem IA.
// Em produção, a leitura e o resumo vêm de um modelo; aqui fica a regra determinística
// que decide o destino, para testar o fluxo e servir de referência ao modelo.
import { dataDeRevisao, periodoPadrao } from './revisao';
import type { Pendencia, Sugestao } from './tipos';

export interface MensagemEmail {
  de: string;
  para: string[];
  data: string; // AAAA-MM-DD
  texto: string;
}

export interface ConversaEmail {
  assunto: string;
  usuario: string; // e-mail do usuário
  mensagens: MensagemEmail[]; // em ordem cronológica
  prazoCitado?: string; // extraído pelo modelo
  resumo?: string; // extraído pelo modelo
}

const PEDIDO = /(pode|poderia|consegue|preciso|envie|mande|me (manda|envia)|\?)/i;
const ENCERRADO = /(obrigad[oa]|recebido|perfeito|resolvido|fechado|combinado)[.!]?\s*$/i;
const URGENTE = /(hoje|urgente|amanhã|amanha|asap)/i;

export function triar(c: ConversaEmail, hoje: string): Sugestao<Pendencia> {
  const ultima = c.mensagens[c.mensagens.length - 1];
  const doUsuario = ultima.de === c.usuario;
  const resumo = c.resumo ?? c.assunto;

  if (!doUsuario && ENCERRADO.test(ultima.texto.trim()) && !PEDIDO.test(ultima.texto)) {
    return { valor: { resumo, proximoPasso: 'Nada pendente.', responsavel: 'usuario', destino: 'Arquivo' }, motivo: 'A última mensagem encerra o assunto.', especialista: 'Triagem' };
  }

  if (!doUsuario && PEDIDO.test(ultima.texto)) {
    const periodo = periodoPadrao({ hoje, prazo: c.prazoCitado, pedidoUrgente: URGENTE.test(ultima.texto) });
    return {
      valor: { resumo, proximoPasso: 'Responder ao pedido.', responsavel: 'usuario', destino: 'Pendencias', periodo, revisaoEm: dataDeRevisao(periodo, hoje, c.prazoCitado), prazoCitado: c.prazoCitado },
      motivo: c.prazoCitado ? `Há um pedido para você com prazo em ${c.prazoCitado}.` : 'Há um pedido para você.',
      especialista: 'Triagem',
    };
  }

  if (doUsuario && PEDIDO.test(ultima.texto)) {
    const outro = ultima.para[0] ?? 'destinatário';
    const periodo = periodoPadrao({ hoje, prazo: c.prazoCitado, delegada: true });
    return {
      valor: { resumo, proximoPasso: `Aguardar retorno de ${outro}.`, responsavel: outro, destino: 'Pendencias', periodo, revisaoEm: dataDeRevisao(periodo, hoje, c.prazoCitado), prazoCitado: c.prazoCitado },
      motivo: `Você pediu algo e aguarda retorno de ${outro}.`,
      especialista: 'Triagem',
    };
  }

  return { valor: { resumo, proximoPasso: 'Decidir depois.', responsavel: 'usuario', destino: 'CaixaDeEntrada' }, motivo: 'Ainda não dá para saber se há ação.', especialista: 'Triagem' };
}
