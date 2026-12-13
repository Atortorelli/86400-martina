import { useMemo, useState } from 'react';
import { montarDia } from './core/agenda';
import { hhmm } from './core/datas';
import { resumoDaSemana } from './core/equilibrio';
import { propostaDoEmail, respostaAgoraNao, type Perfil } from './core/martina';
import { EMAIL_DA_BEATRIZ, HABITOS, HOJE, JANELA, REGISTROS, REUNIAO, REUNIAO_ANTECIPADA, TAREFAS } from './dados';
import type { Area, Compromisso, Tarefa } from './core/tipos';

type Aba = 'chat' | 'dia' | 'matriz' | 'equilibrio';
interface Msg { de: 'martina' | 'eu'; texto: string; tag?: string }

const NOME_AREA: Record<Area, string> = { Corpo: 'Corpo', Mente: 'Mente', Espirito: 'Espírito', Relacionamentos: 'Relacionamentos', Realizacao: 'Realização' };

function frase(perfil: Perfil, formal: string, informal: string, leve: string) {
  return perfil === 'Executiva' ? formal : perfil === 'Parceira' ? informal : leve;
}

export default function App() {
  const [perfil, setPerfil] = useState<Perfil>('Parceira');
  const [aba, setAba] = useState<Aba>('chat');
  const [passo, setPasso] = useState(0);
  const [pulouAcademia, setPulouAcademia] = useState(false);

  const compromissos: Compromisso[] = passo >= 3 ? [REUNIAO_ANTECIPADA] : [REUNIAO];
  const proposta = useMemo(
    () => propostaDoEmail({ conversa: EMAIL_DA_BEATRIZ, hoje: HOJE, perfil, tituloTarefa: 'Revisar proposta Alfa', area: 'Realizacao', duracaoMin: 90, importante: true, habitos: HABITOS, compromissos: [REUNIAO], tarefas: TAREFAS, janelaDoDia: JANELA }),
    [perfil],
  );
  const tarefas: Tarefa[] = passo >= 2 && proposta.tarefa ? [...TAREFAS, proposta.tarefa] : TAREFAS;
  const dia = montarDia({ habitos: HABITOS, compromissos, tarefas, janelaDoDia: JANELA, habitosPulados: pulouAcademia ? ['academia'] : [] });
  const conflito = dia.conflitos[0];
  const blocoProposta = dia.blocos.find((b) => b.refId === proposta.tarefa?.id);

  const msgs: Msg[] = [
    { de: 'martina', tag: 'Resumo da manhã', texto: frase(perfil,
      'Bom dia, Alex. Hoje há 1 compromisso e 1 prioridade do Q1. O primeiro bloco de foco é às 8h10.\nNotícias: 3 manchetes da sua newsletter estão no fim deste resumo.',
      'Oi, Alex! Hoje tem 1 compromisso e 1 coisa do Q1. Primeiro bloco de foco: 8h10.\nNotícias da sua newsletter lá no fim.',
      'Bom dia, Alex! Dia tranquilo: 1 compromisso, 1 do Q1 e foco a partir das 8h10.\nAs notícias ficaram para a sobremesa, no fim.') },
  ];
  if (passo >= 1) msgs.push({ de: 'martina', tag: 'Triagem · Prioridades · Agenda', texto: proposta.texto });
  if (passo >= 2) msgs.push({ de: 'eu', texto: 'Confirmar' }, { de: 'martina', texto: frase(perfil, 'Feito. Pendência, tarefa e bloco registrados.', 'Pronto, tudo anotado.', 'Feito! Já está tudo no lugar.') });
  if (passo >= 3) {
    msgs.push({ de: 'martina', tag: 'Agenda', texto: frase(perfil,
      'Imprevisto: a reunião de equipe foi antecipada para 7h e coincide com a academia. Na semana passada você fez 0 de 3 academias. Deseja manter, recolocar ou pular?',
      'Imprevisto: a reunião passou para 7h e bate com a academia. Semana passada foram 0 de 3. Mantém, muda ou pula?',
      'Imprevisto: a reunião quer o lugar da academia às 7h. Semana passada foram 0 de 3. Quem fica com o horário?') });
  }
  if (passo >= 4) {
    msgs.push({ de: 'eu', texto: pulouAcademia ? 'Pular hoje' : 'Agora não' }, { de: 'martina', texto: pulouAcademia ? frase(perfil, 'Entendido, academia fora hoje. O dia foi remontado.', 'Beleza, sem academia hoje. Remontei o dia.', 'Combinado, a academia descansa hoje. Dia remontado.') : respostaAgoraNao(perfil) });
  }

  const avancar = (n: number) => () => setPasso(n);
  const botoes: { label: string; on: () => void; primary?: boolean }[] =
    passo === 0 ? [{ label: 'Simular e-mail da Beatriz', on: avancar(1), primary: true }]
    : passo === 1 ? [{ label: 'Confirmar', on: avancar(2), primary: true }, { label: 'Ajustar', on: avancar(1) }]
    : passo === 2 ? [{ label: 'Simular imprevisto', on: avancar(3), primary: true }, { label: 'Desfazer', on: avancar(1) }]
    : passo === 3 ? [{ label: 'Pular hoje', on: () => { setPulouAcademia(true); setPasso(4); }, primary: true }, { label: 'Agora não', on: avancar(4) }]
    : [{ label: 'Recomeçar', on: () => { setPulouAcademia(false); setPasso(0); }, primary: true }];

  const equilibrio = resumoDaSemana(REGISTROS, 'W51');
  const porQ = (q: string) => tarefas.filter((t) => t.quadrante === q);

  return (
    <main className="phone" aria-label="Protótipo da Martina">
      <header className="top">
        <div className="avatar" aria-hidden="true">M</div>
        <div><h1>Martina</h1><small>86400 · Matriz do Tempo</small></div>
        <label className="sr-only" htmlFor="perfil" style={{ position: 'absolute', left: -9999 }}>Perfil</label>
        <select id="perfil" value={perfil} onChange={(e) => setPerfil(e.target.value as Perfil)}>
          <option>Executiva</option><option>Parceira</option><option>Leve</option>
        </select>
      </header>

      <section className="body">
        {aba === 'chat' && msgs.map((m, i) => (
          <div key={i} className={`msg ${m.de === 'eu' ? 'me' : ''}`}>
            {m.tag && <span className="tag">{m.tag}</span>}
            <div className="bubble">{m.texto}</div>
          </div>
        ))}

        {aba === 'dia' && (<>
          <h2>Segunda, 14/12</h2>
          {dia.blocos.map((b) => (
            <div className="row" key={b.refId + b.inicio}>
              <span className="time">{hhmm(b.inicio)}</span>
              <div className="card" style={{ flex: 1, borderLeft: `4px solid ${b.refId === blocoProposta?.refId ? 'var(--accent)' : '#9aa0a8'}` }}>
                <strong>{b.titulo}</strong>
                <div className="muted">{NOME_AREA[b.area]} · {b.origem === 'habito' ? 'hábito' : b.origem} · até {hhmm(b.fim)}</div>
              </div>
            </div>
          ))}
          {conflito && !pulouAcademia && <p className="warn">Aguardando sua decisão: {conflito.habito.nome} × {conflito.compromisso.titulo}</p>}
          <p className="muted">{Math.round(dia.minutosLivres / 60)} h livres na janela do dia.</p>
        </>)}

        {aba === 'matriz' && (
          <div className="grid2">
            {(['Q1', 'Q2', 'Q3', 'Q4'] as const).map((q) => (
              <div className="card" key={q} style={{ minHeight: 140, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <strong>{{ Q1: 'Q1 · Fazer primeiro', Q2: 'Q2 · Reservar tempo', Q3: 'Q3 · Delegar?', Q4: 'Q4 · Vale manter?' }[q]}</strong>
                {porQ(q).map((t) => <span key={t.id} className={`chip ${t.id === proposta.tarefa?.id ? 'new' : ''}`}>{t.titulo}</span>)}
              </div>
            ))}
          </div>
        )}

        {aba === 'equilibrio' && (<>
          <h2>Semana atual · planejado × realizado</h2>
          {equilibrio.map((a) => (
            <div className="card" key={a.area} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong>{NOME_AREA[a.area]}</strong>
                <span className="muted">{a.realizadoMin / 60} de {a.planejadoMin / 60} h · {Math.round(a.pct * 100)}%</span>
              </div>
              <div className="bar"><div className={a.alerta ? 'low' : ''} style={{ width: `${Math.round(a.pct * 100)}%` }} /></div>
              {a.alerta && <span className="warn">Perdendo espaço nesta semana</span>}
            </div>
          ))}
        </>)}
      </section>

      {aba === 'chat' && (
        <div className="actions">
          {botoes.map((b) => <button key={b.label} className={`btn ${b.primary ? 'primary' : ''}`} onClick={b.on}>{b.label}</button>)}
        </div>
      )}
      <nav className="tabs">
        {([['chat', 'Martina'], ['dia', 'Meu Dia'], ['matriz', 'Matriz'], ['equilibrio', 'Equilíbrio']] as const).map(([id, label]) => (
          <button key={id} aria-current={aba === id ? 'page' : undefined} onClick={() => setAba(id)}>{label}</button>
        ))}
      </nav>
    </main>
  );
}
