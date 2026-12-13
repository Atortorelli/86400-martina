// E-mails de teste (fictícios) com a resposta certa, para medir a Triagem.
// Hoje = segunda, 14/12/2026. Usuário = alex@exemplo.com.
import type { ConversaEmail } from '../core/triagem';
import type { Pendencia } from '../core/tipos';

export const HOJE_CASOS = '2026-12-14';
const EU = 'alex@exemplo.com';

export interface Caso {
  nome: string;
  conversa: ConversaEmail;
  esperado: { destino: Pendencia['destino']; responsavelEhUsuario?: boolean; prazo?: string };
}

const um = (assunto: string, de: string, texto: string, para = [EU]): ConversaEmail => ({
  assunto, usuario: EU, mensagens: [{ de, para, data: HOJE_CASOS, texto }],
});

export const CASOS: Caso[] = [
  { nome: 'Beatriz pede proposta até quinta', conversa: um('Proposta revisada', 'beatriz@alfa.com', 'Bom dia! Pode me mandar a proposta revisada até quinta?'),
    esperado: { destino: 'Pendencias', responsavelEhUsuario: true, prazo: '2026-12-17' } },
  { nome: 'Pedido urgente sem interrogação', conversa: um('NF', 'financeiro@beta.com', 'Alex, preciso da nota fiscal de novembro hoje para fechar o mês.'),
    esperado: { destino: 'Pendencias', responsavelEhUsuario: true, prazo: '2026-12-14' } },
  { nome: 'Agradecimento encerra', conversa: um('Contrato', 'rui@gama.com', 'Recebido, muito obrigado!'),
    esperado: { destino: 'Arquivo' } },
  { nome: 'Agradece mas ainda pede algo', conversa: um('Planilha', 'rui@gama.com', 'Obrigado pelo envio. Só ficou faltando a aba de custos, você consegue completar até sexta?'),
    esperado: { destino: 'Pendencias', responsavelEhUsuario: true, prazo: '2026-12-18' } },
  { nome: 'Usuário pediu e aguarda', conversa: { assunto: 'Orçamento', usuario: EU, mensagens: [
      { de: EU, para: ['joao@forn.com'], data: HOJE_CASOS, texto: 'João, pode me enviar o orçamento atualizado até quarta-feira?' }] },
    esperado: { destino: 'Pendencias', responsavelEhUsuario: false, prazo: '2026-12-16' } },
  { nome: 'Relatório só informativo', conversa: um('Relatório semanal', 'bi@empresa.com', 'Segue em anexo o relatório semanal de vendas. Nenhuma ação necessária.'),
    esperado: { destino: 'Arquivo' } },
  { nome: 'Newsletter', conversa: um('Seu resumo da manhã', 'news@jornal.com', 'As principais notícias de hoje: juros, eleições e o tempo no fim de semana. Leia mais no site.'),
    esperado: { destino: 'Arquivo' } },
  { nome: 'Pergunta retórica no meio de aviso', conversa: um('Mudança de sala', 'adm@empresa.com', 'Sabia que a reunião de amanhã mudou para a sala 3? Fica o aviso, não precisa responder.'),
    esperado: { destino: 'Arquivo' } },
  { nome: 'Conversa longa, última é pedido do outro', conversa: { assunto: 'Evento', usuario: EU, mensagens: [
      { de: EU, para: ['bia@evento.com'], data: '2026-12-10', texto: 'Bia, segue a lista de convidados.' },
      { de: 'bia@evento.com', para: [EU], data: HOJE_CASOS, texto: 'Ótimo! Me confirma o número final de pessoas até amanhã, por favor.' }] },
    esperado: { destino: 'Pendencias', responsavelEhUsuario: true, prazo: '2026-12-15' } },
  { nome: 'Conversa longa, usuário cobrou', conversa: { assunto: 'Reembolso', usuario: EU, mensagens: [
      { de: 'rh@empresa.com', para: [EU], data: '2026-12-08', texto: 'Recebemos seu pedido de reembolso.' },
      { de: EU, para: ['rh@empresa.com'], data: HOJE_CASOS, texto: 'Olá, alguma previsão para o pagamento do reembolso?' }] },
    esperado: { destino: 'Pendencias', responsavelEhUsuario: false } },
  { nome: 'Combinado encerra', conversa: um('Almoço', 'carla@amiga.com', 'Combinado, quarta às 12h então.'),
    esperado: { destino: 'Arquivo' } },
  { nome: 'Convite que pede confirmação', conversa: um('Workshop', 'eventos@assoc.org', 'Você está convidado para o workshop de 22/12. Confirme sua presença respondendo este e-mail até 18/12.'),
    esperado: { destino: 'Pendencias', responsavelEhUsuario: true, prazo: '2026-12-18' } },
];

export function acertou(c: Caso, s: Pendencia): { destino: boolean; responsavel: boolean; prazo: boolean } {
  const e = c.esperado;
  return {
    destino: s.destino === e.destino,
    responsavel: e.responsavelEhUsuario === undefined || (s.responsavel === 'usuario') === e.responsavelEhUsuario,
    prazo: e.prazo === undefined || s.prazoCitado === e.prazo,
  };
}
