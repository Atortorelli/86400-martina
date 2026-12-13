// Dados de exemplo do protótipo (fictícios).
import type { RegistroBloco } from './core/equilibrio';
import type { ConversaEmail } from './core/triagem';
import type { Compromisso, Habito, Tarefa } from './core/tipos';

export const HOJE = '2026-12-14'; // segunda
export const JANELA: [number, number] = [420, 1260]; // 7h–21h

export const HABITOS: Habito[] = [
  { id: 'academia', nome: 'Academia', area: 'Corpo', duracaoMin: 60, janela: [420, 480], tipo: 'fixo', inicioFixo: 420 },
  { id: 'leitura', nome: 'Leitura', area: 'Mente', duracaoMin: 30, janela: [1140, 1260], tipo: 'flexivel' },
  { id: 'almoco', nome: 'Almoço com a família', area: 'Relacionamentos', duracaoMin: 60, janela: [720, 840], tipo: 'flexivel' },
];

export const REUNIAO: Compromisso = { id: 'reuniao', titulo: 'Reunião de equipe', area: 'Realizacao', inicio: 630, fim: 690, comOutrasPessoas: true };
export const REUNIAO_ANTECIPADA: Compromisso = { ...REUNIAO, inicio: 420, fim: 480 };

export const TAREFAS: Tarefa[] = [
  { id: 'nf', titulo: 'Enviar NF de novembro', area: 'Realizacao', duracaoMin: 30, prazo: '2026-12-15', importante: true, quadrante: 'Q1', adiamentos: 0 },
  { id: 'treino', titulo: 'Plano de treino 2027', area: 'Corpo', duracaoMin: 45, importante: true, quadrante: 'Q2', adiamentos: 0 },
  { id: 'pesquisa', titulo: 'Pesquisa do fornecedor', area: 'Realizacao', duracaoMin: 20, prazo: '2026-12-16', importante: false, quadrante: 'Q3', delegada: true, adiamentos: 0 },
  { id: 'fotos', titulo: 'Organizar fotos antigas', area: 'Relacionamentos', duracaoMin: 60, importante: false, quadrante: 'Q4', adiamentos: 0 },
];

export const EMAIL_DA_BEATRIZ: ConversaEmail = {
  assunto: 'Proposta revisada',
  usuario: 'alex@exemplo.com',
  prazoCitado: '2026-12-17',
  resumo: 'A Beatriz, da Construtora Alfa, pede a proposta revisada até quinta (17/12)',
  mensagens: [{ de: 'beatriz@alfa.com', para: ['alex@exemplo.com'], data: HOJE, texto: 'Bom dia! Pode me mandar a proposta revisada até quinta?' }],
};

const reg = (area: RegistroBloco['area'], minutos: number, feito: boolean, habitoId?: string): RegistroBloco => ({ area, minutos, feito, semana: 'W51', habitoId });
export const REGISTROS: RegistroBloco[] = [
  reg('Corpo', 60, true, 'academia'), reg('Corpo', 60, false, 'academia'), reg('Corpo', 60, false, 'academia'),
  reg('Mente', 30, true, 'leitura'), reg('Mente', 30, true, 'leitura'), reg('Mente', 30, false, 'leitura'),
  reg('Espirito', 30, true), reg('Espirito', 30, true),
  reg('Relacionamentos', 60, true, 'almoco'), reg('Relacionamentos', 60, false, 'almoco'), reg('Relacionamentos', 60, false, 'almoco'),
  reg('Realizacao', 600, true), reg('Realizacao', 120, false),
];
