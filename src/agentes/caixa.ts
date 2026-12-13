// E-mails de exemplo que chegam no protótipo (fictícios). Hoje = segunda, 14/12/2026.
// "extracao" e "interpretacao" simulam o que a IA devolveria, para o protótipo rodar
// no navegador sem chave de API. No servidor, a Tri usa o extrator do Claude.
import type { ConversaEmail } from '../core/triagem';
import type { Interpretacao } from './ana';
import type { Extracao } from './tri';

export interface EmailExemplo {
  id: string;
  conversa: ConversaEmail;
  extracao: Extracao;
  interpretacao: Interpretacao;
}

const EU = 'alex@exemplo.com';
const HOJE = '2026-12-14';
const de = (quem: string, texto: string, assunto: string): ConversaEmail => ({ assunto, usuario: EU, mensagens: [{ de: quem, para: [EU], data: HOJE, texto }] });

export const CAIXA: EmailExemplo[] = [
  {
    id: 'beatriz',
    conversa: de('beatriz@alfa.com', 'Bom dia! Pode me mandar a proposta revisada até quinta?', 'Proposta revisada'),
    extracao: { situacao: 'pedido_para_usuario', resumo: 'A Beatriz, da Construtora Alfa, pede a proposta revisada até quinta (17/12).', prazo: '2026-12-17', urgente: false, responsavel: 'usuario' },
    interpretacao: { titulo: 'Revisar proposta Alfa', area: 'Realizacao', duracaoMin: 90, importante: true, motivoImportancia: 'É de cliente.' },
  },
  {
    id: 'relatorio',
    conversa: de('bi@empresa.com', 'Segue em anexo o relatório semanal de vendas. Nenhuma ação necessária.', 'Relatório semanal'),
    extracao: { situacao: 'informativo', resumo: 'Relatório semanal de vendas, só para leitura.', prazo: null, urgente: false, responsavel: 'usuario' },
    interpretacao: { titulo: 'Ler relatório', area: 'Realizacao', duracaoMin: 10, importante: false, motivoImportancia: 'Informativo.' },
  },
  {
    id: 'carla',
    conversa: de('carla@amiga.com', 'Saudade! Vamos almoçar na quinta? Me confirma até quarta.', 'Almoço'),
    extracao: { situacao: 'pedido_para_usuario', resumo: 'A Carla convida para almoçar na quinta e pede confirmação até quarta (16/12).', prazo: '2026-12-16', urgente: false, responsavel: 'usuario' },
    interpretacao: { titulo: 'Confirmar almoço com a Carla', area: 'Relacionamentos', duracaoMin: 10, importante: true, motivoImportancia: 'Pessoa prioritária.' },
  },
  {
    id: 'joao',
    conversa: { assunto: 'Orçamento', usuario: EU, mensagens: [{ de: EU, para: ['joao@forn.com'], data: HOJE, texto: 'João, pode me enviar o orçamento atualizado até quarta-feira?' }] },
    extracao: { situacao: 'aguardando_outro', resumo: 'Você pediu ao João o orçamento atualizado até quarta (16/12).', prazo: '2026-12-16', urgente: false, responsavel: 'joao@forn.com' },
    interpretacao: { titulo: 'Orçamento do João', area: 'Realizacao', duracaoMin: 15, importante: true, motivoImportancia: 'Fornecedor.' },
  },
  {
    id: 'workshop',
    conversa: de('eventos@assoc.org', 'Você está convidado para o workshop de 22/12. Confirme sua presença até 18/12.', 'Workshop'),
    extracao: { situacao: 'pedido_para_usuario', resumo: 'Convite para o workshop de 22/12, com confirmação até sexta (18/12).', prazo: '2026-12-18', urgente: false, responsavel: 'usuario' },
    interpretacao: { titulo: 'Responder convite do workshop', area: 'Mente', duracaoMin: 10, importante: false, motivoImportancia: 'Sem ligação com metas.' },
  },
];

/** Extrator simulado: devolve o que a IA devolveria para cada e-mail de exemplo. */
export const extratorSimulado = async (c: ConversaEmail) => CAIXA.find((e) => e.conversa === c)?.extracao ?? null;
