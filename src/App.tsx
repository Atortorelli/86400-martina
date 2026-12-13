// Layout v1: Meu Dia em tela única, respondendo "o que eu faço agora?" em 5 segundos.
// Agora → até 3 cartões da Martina → linha do tempo do dia → Equilíbrio em uma linha.
// Prioriza (quadrantes) e Equilíbrio completo nas abas; captura num botão fixo.
import { useEffect, useState } from 'react';
import { montarDia } from './core/agenda';
import { hhmm } from './core/datas';
import { linhaDeHistorico, resumoDaSemana, type RegistroBloco } from './core/equilibrio';
import { respostaAgoraNao, type Perfil } from './core/martina';
import { ana, type EntregaAna } from './agentes/ana';
import { CAIXA, extratorSimulado } from './agentes/caixa';
import { propor, type Proposta } from './agentes/martina';
import { tri, type EntregaTri } from './agentes/tri';
import { HABITOS, HOJE, JANELA, REGISTROS, REUNIAO, REUNIAO_ANTECIPADA, TAREFAS } from './dados';
import type { Area, Bloco, Habito, Quadrante, Tarefa } from './core/tipos';

type Aba = 'dia' | 'matriz' | 'equilibrio';
type Estado = 'pendente' | 'aceito' | 'depois';
type Imprevisto = 'pendente' | 'recolocar' | 'manter' | 'pular' | 'depois';

const AGORA = 400; // 6h40
// Frases de abertura, uma por dia em rodízio (texto do Alex, revisado).
export const FRASES_ABERTURA = [
  'O dia tem 86.400 segundos.\nEm cada um, escolhemos quem queremos ser.\nGrandes ou pequenas, todas as decisões importam.',
  '86.400 segundos por dia.\nCada decisão conta.\nVocê escolhe quem quer ser.',
  'Bom dia, Alex.\nHoje são 86.400 segundos para escolher quem você quer ser.\nVamos começar pelo que importa?',
];
const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const NOME_AREA: Record<Area, string> = { Corpo: 'Corpo', Mente: 'Mente', Espirito: 'Espírito', Relacionamentos: 'Relacionamentos', Realizacao: 'Realização' };
const CURTO: Record<Area, string> = { Corpo: 'Corpo', Mente: 'Mente', Espirito: 'Espírito', Relacionamentos: 'Relações', Realizacao: 'Realização' };
const COR_AREA: Record<Area, string> = { Corpo: '#2e8b57', Mente: '#6b4fbb', Espirito: '#c08a12', Relacionamentos: '#c2416b', Realizacao: '#2347b8' };

const frase = (p: Perfil, formal: string, informal: string, leve: string) => (p === 'Executiva' ? formal : p === 'Parceira' ? informal : leve);
const duracao = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`);

interface Cartao { id: string; tag: string; alerta: string; recomendacao: string; botoes: { label: string; on: () => void; tipo?: 'primario' | 'discreto' }[] }

export default function App() {
  const [perfil, setPerfil] = useState<Perfil>('Parceira');
  const [aba, setAba] = useState<Aba>('dia');
  const [resumo, setResumo] = useState<Estado>('pendente');
  // E-mails que já chegaram, cada um com o trabalho da Tri e da Ana e o estado do cartão.
  const [chegados, setChegados] = useState(1);
  const [processados, setProcessados] = useState<{ id: string; t: EntregaTri; a: EntregaAna; estado: Estado | 'arquivado' }[]>([]);
  const [bastidores, setBastidores] = useState(false);
  const [imp, setImp] = useState<Imprevisto>('pendente');
  const [captura, setCaptura] = useState<'nenhuma' | Estado>('nenhuma');
  const [capturaAberta, setCapturaAberta] = useState(false);
  const [aviso, setAviso] = useState('');
  const [abertura, setAbertura] = useState(true);
  const [diaIdx, setDiaIdx] = useState(0);

  const aceitas = processados.filter((p) => p.estado === 'aceito');
  const tarefasDeEmail = aceitas.flatMap((p) => (p.a.tarefa ? [p.a.tarefa] : []));
  const aguardando = aceitas.filter((p) => p.t.sugestao.valor.destino === 'Pendencias' && p.t.sugestao.valor.responsavel !== 'usuario');

  // A Tri e a Ana trabalham a cada e-mail que chega; a Martina transforma em cartão.
  useEffect(() => {
    const novos = CAIXA.slice(0, chegados).filter((e) => !processados.some((p) => p.id === e.id));
    if (!novos.length) return;
    let vivo = true;
    (async () => {
      const prontos: { id: string; t: EntregaTri; a: EntregaAna; estado: Estado }[] = [];
      for (const e of novos) {
        const t = await tri(e.conversa, HOJE, extratorSimulado);
        const a = ana({ entregaTri: t, interpretacao: e.interpretacao, id: `t-${e.id}`, hoje: HOJE, habitos: HABITOS, compromissos: [REUNIAO], tarefas: [...TAREFAS, ...tarefasDeEmail], janelaDoDia: JANELA });
        prontos.push({ id: e.id, t, a, estado: 'pendente' });
      }
      if (vivo) setProcessados((ps) => [...ps, ...prontos]);
    })();
    return () => { vivo = false; };
  }, [chegados]); // eslint-disable-line react-hooks/exhaustive-deps

  // O imprevisto chega depois que o primeiro e-mail foi tratado.
  const imprevistoChegou = processados.some((p) => p.estado !== 'pendente');
  const compromissos = imprevistoChegou ? [REUNIAO_ANTECIPADA] : [REUNIAO];
  const habitos: Habito[] = HABITOS.map((h) => (h.id === 'academia' && imp === 'recolocar' ? { ...h, inicioFixo: 1080, janela: [1080, 1140] } : h));
  const contador: Tarefa = { id: 'contador', titulo: 'Ligar para o contador', area: 'Realizacao', duracaoMin: 15, prazo: '2026-12-18', importante: true, quadrante: 'Q2', adiamentos: 0 };
  const tarefas: Tarefa[] = [...TAREFAS, ...tarefasDeEmail, ...(captura === 'aceito' ? [contador] : [])];
  const dia = montarDia({ habitos, compromissos, tarefas, janelaDoDia: JANELA, habitosPulados: imp === 'pular' ? ['academia'] : [] });
  const conflito = dia.conflitos[0];

  const quadranteDe = (b: Bloco): Quadrante => (b.origem === 'tarefa' ? (tarefas.find((t) => t.id === b.refId)?.quadrante ?? 'Q2') : b.origem === 'compromisso' && b.refId === REUNIAO.id && imprevistoChegou ? 'Q1' : 'Q2');
  const linhaDoTempo = [...dia.blocos];
  if (conflito && imp !== 'pular') linhaDoTempo.push({ inicio: conflito.habito.inicioFixo ?? conflito.habito.janela[0], fim: (conflito.habito.inicioFixo ?? conflito.habito.janela[0]) + conflito.habito.duracaoMin, titulo: conflito.habito.nome, area: conflito.habito.area, origem: 'habito', refId: conflito.habito.id });
  linhaDoTempo.sort((a, b) => a.inicio - b.inicio);

  const proximo = linhaDoTempo.find((b) => b.inicio >= AGORA);
  const agora = proximo
    ? { titulo: `Livre até ${hhmm(proximo.inicio)}`, meta: `Próximo: ${proximo.titulo}, em ${duracao(proximo.inicio - AGORA)}` }
    : { titulo: 'Dia livre', meta: 'Nada mais na agenda hoje.' };

  const agoraNao = (set: (e: 'depois') => void) => () => { set('depois'); setAviso(respostaAgoraNao(perfil)); };
  const cartoes: Cartao[] = [];
  if (captura === 'pendente') cartoes.push({ id: 'cap', tag: 'Captura', alerta: 'Ligar para o contador até sexta (18/12).', recomendacao: 'Sugiro Q2 e 15 minutos.', botoes: [
    { label: 'Aceitar', tipo: 'primario', on: () => { setCaptura('aceito'); setAviso('Tarefa no Q2.'); } },
    { label: 'Agora não', tipo: 'discreto', on: agoraNao(setCaptura) }] });
  if (resumo === 'pendente') cartoes.push({ id: 'resumo', tag: 'Resumo da manhã', alerta: frase(perfil, '1 compromisso e 1 prioridade do Q1 hoje.', 'Hoje tem 1 compromisso e 1 coisa do Q1.', 'Dia tranquilo: 1 compromisso e 1 do Q1.'), recomendacao: 'Notícias: [3 manchetes da sua newsletter], com link para a edição.', botoes: [
    { label: 'Ok', tipo: 'primario', on: () => setResumo('aceito') },
    { label: 'Agora não', tipo: 'discreto', on: agoraNao(setResumo) }] });
  const marcar = (id: string, estado: Estado | 'arquivado') => setProcessados((ps) => ps.map((p) => (p.id === id ? { ...p, estado } : p)));
  for (const p of processados.filter((x) => x.estado === 'pendente')) {
    const pr: Proposta = propor(perfil, p.t, p.a);
    cartoes.push({ id: p.id, tag: pr.tag, alerta: pr.alerta, recomendacao: pr.recomendacao, botoes: [
      { label: pr.aceitar, tipo: 'primario', on: () => {
        marcar(p.id, pr.acao.tipo === 'arquivar' ? 'arquivado' : 'aceito');
        setAviso(pr.acao.tipo === 'arquivar' ? 'Arquivado. Dá para desfazer.' : pr.acao.tipo === 'aguardar' ? `Em Aguardando retorno. Reviso dia ${pr.acao.revisaoEm.split('-').reverse().slice(0, 2).join('/')}.` : frase(perfil, 'Tarefa registrada.', 'Pronto, anotado.', 'Feito! Já está no lugar.'));
      } },
      { label: 'Ajustar', on: () => setAviso('No app, o Ajustar abre quadrante, horário e duração para você mudar.') },
      { label: 'Agora não', tipo: 'discreto', on: () => { marcar(p.id, 'depois'); setAviso(respostaAgoraNao(perfil)); } }] });
  }
  if (imprevistoChegou && imp === 'pendente' && conflito) cartoes.push({ id: 'imp', tag: 'Agenda', alerta: `Imprevisto: a ${conflito.compromisso.titulo.toLowerCase()} foi para ${hhmm(conflito.compromisso.inicio)} e bate com a ${conflito.habito.nome.toLowerCase()}.`, recomendacao: `${linhaDeHistorico(REGISTROS, conflito.habito.id, 'W51', 'W50')} Recomendo recolocar às 18h.`, botoes: [
    { label: 'Aceitar', tipo: 'primario', on: () => { setImp('recolocar'); setAviso('Academia recolocada às 18h.'); } },
    { label: 'Manter', on: () => { setImp('manter'); setAviso('Academia mantida. A reunião é com a equipe, então combinar fica com você.'); } },
    { label: 'Pular hoje', on: () => { setImp('pular'); setAviso('Academia fora hoje. Registrado, sem cobrança.'); } }] });
  const visiveis = cartoes.slice(0, 3);
  const naFila = cartoes.length - visiveis.length;

  // Cada tarefa aceita entra como planejado na área dela.
  const planejadoNovo: RegistroBloco[] = tarefasDeEmail.map((t) => ({ area: t.area, minutos: t.duracaoMin, feito: false, semana: 'W51' }));
  const equilibrio = resumoDaSemana([...REGISTROS, ...planejadoNovo], 'W51');
  const emAlerta = equilibrio.filter((a) => a.alerta).map((a) => NOME_AREA[a.area]);
  const porQ = (q: Quadrante) => tarefas.filter((t) => t.quadrante === q);
  const novas = new Set([...tarefasDeEmail.map((t) => t.id), 'contador']);

  return (
    <main className="phone" aria-label="Protótipo da Martina">
      <header className="top">
        <div style={{ flex: 1 }}>
          <h1>{{ dia: 'Meu Dia', matriz: 'Prioriza', equilibrio: 'Meu Equilíbrio' }[aba]}</h1>
          <small>Segunda, 14/12 · {hhmm(AGORA)}</small>
        </div>
        <label htmlFor="perfil" style={{ position: 'absolute', left: -9999 }}>Tom da Martina</label>
        <select id="perfil" value={perfil} onChange={(e) => setPerfil(e.target.value as Perfil)}>
          <option>Executiva</option><option>Parceira</option><option>Leve</option>
        </select>
      </header>

      <section className="body">
        {aba === 'dia' && (<>
          <div className="agora">
            <span className="rotulo">Agora</span>
            <strong>{agora.titulo}</strong>
            <span>{agora.meta}</span>
          </div>

          {aviso && <div className="aviso"><span>{aviso}</span><button onClick={() => setAviso('')}>Ok</button></div>}

          {visiveis.map((c) => (
            <article className="card cartao" key={c.id}>
              <span className="muted">Martina · {c.tag}</span>
              <strong>{c.alerta}</strong>
              <p>{c.recomendacao}</p>
              <div className="botoes">
                {c.botoes.map((b) => <button key={b.label} className={`btn ${b.tipo ?? ''}`} onClick={b.on}>{b.label}</button>)}
              </div>
            </article>
          ))}
          {naFila > 0 && <p className="muted">+{naFila} na fila. A Martina mostra no máximo 3 de cada vez.</p>}
          <div className="demo">
            <button className="btn" disabled={chegados >= CAIXA.length} onClick={() => setChegados(chegados + 1)}>{chegados >= CAIXA.length ? 'Todos os e-mails chegaram' : `Simular e-mail chegando (${CAIXA.length - chegados})`}</button>
            <button className="btn discreto" onClick={() => setBastidores(!bastidores)}>{bastidores ? 'Esconder bastidores' : 'Ver bastidores'}</button>
          </div>
          {bastidores && (
            <div className="card bastidores">
              <span className="muted">Só no protótipo: o que a Tri e a Ana entregaram à Martina</span>
              {processados.map((p) => {
                const v = p.t.sugestao.valor;
                return (
                  <div key={p.id}>
                    <strong>{CAIXA.find((e) => e.id === p.id)?.conversa.assunto}</strong>
                    <div>Tri ({p.t.fonte === 'ia' ? 'IA simulada' : 'regra v1'}): {v.destino}{v.responsavel !== 'usuario' ? `, aguardando ${v.responsavel}` : ''}{v.prazoCitado ? `, prazo ${v.prazoCitado}` : ''}{v.revisaoEm ? `, revisão ${v.revisaoEm} (${v.periodo})` : ''}</div>
                    <div>Ana: {p.a.tarefa ? `${p.a.tarefa.quadrante}, ${p.a.quadranteMotivo} ${p.a.motivoImportancia} ${NOME_AREA[p.a.tarefa.area]}, ${p.a.tarefa.duracaoMin} min${p.a.bloco ? `, Agenda: ${hhmm(p.a.bloco.inicio)}` : ', Agenda: sem horário'}` : 'não vira tarefa'}</div>
                    <div className="muted">Cartão: {p.estado}</div>
                  </div>
                );
              })}
            </div>
          )}

          <h2>Hoje</h2>
          {linhaDoTempo.map((b) => {
            const q = quadranteDe(b);
            const emConflito = conflito && b.refId === conflito.habito.id && imp === 'pendente';
            return (
              <div className="row" key={b.refId + b.inicio}>
                <span className="time">{hhmm(b.inicio)}</span>
                <div className="card item" style={emConflito ? { borderColor: '#c2620f' } : undefined}>
                  <div style={{ flex: 1 }}>
                    <strong>{b.titulo}</strong>
                    <div className="muted"><span className="ponto" style={{ background: COR_AREA[b.area] }} />{NOME_AREA[b.area]} · {b.origem === 'habito' ? 'hábito' : b.origem} · {duracao(b.fim - b.inicio)}{emConflito ? ' · em conflito' : ''}</div>
                  </div>
                  <span className={`selo ${q}`}>{q}</span>
                </div>
              </div>
            );
          })}

          <button className="card linha-equilibrio" onClick={() => setAba('equilibrio')}>
            <span className="muted">Equilíbrio da semana</span>
            <div className="pontos">
              {equilibrio.map((a) => (
                <div key={a.area}>
                  <span className="ponto grande" style={a.alerta ? { border: `3px solid ${COR_AREA[a.area]}` } : { background: COR_AREA[a.area] }} />
                  <small>{CURTO[a.area]} {Math.round(a.pct * 100)}%</small>
                </div>
              ))}
            </div>
            {emAlerta.length > 0 && <span className="warn">Em alerta: {emAlerta.join(', ')}</span>}
          </button>
        </>)}

        {aba === 'matriz' && (<>
          <div className="grid2">
            {(['Q1', 'Q2', 'Q3', 'Q4'] as const).map((q) => (
              <div className="card" key={q} style={{ minHeight: 140, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <strong>{{ Q1: 'Q1 · Fazer primeiro', Q2: 'Q2 · Reservar tempo', Q3: 'Q3 · Delegar?', Q4: 'Q4 · Vale manter?' }[q]}</strong>
                {porQ(q).map((t) => <span key={t.id} className={`chip ${novas.has(t.id) ? 'new' : ''}`}>{t.titulo}</span>)}
              </div>
            ))}
          </div>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <strong>Aguardando retorno</strong>
            {aguardando.length === 0 && <span className="muted">Ninguém por enquanto.</span>}
            {aguardando.map((p) => <span key={p.id}>{p.t.sugestao.valor.resumo} <span className="muted">Revisão {p.t.sugestao.valor.revisaoEm?.split('-').reverse().slice(0, 2).join('/')}</span></span>)}
          </div>
        </>)}

        {aba === 'equilibrio' && (<>
          <h2>Semana atual · planejado × realizado</h2>
          {equilibrio.map((a) => (
            <div className="card" key={a.area} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong><span className="ponto" style={{ background: COR_AREA[a.area] }} />{NOME_AREA[a.area]}</strong>
                <span className="muted">{a.realizadoMin / 60} de {a.planejadoMin / 60} h · {Math.round(a.pct * 100)}%</span>
              </div>
              <div className="bar"><div className={a.alerta ? 'low' : ''} style={{ width: `${Math.round(a.pct * 100)}%` }} /></div>
              {a.alerta && <span className="warn">Perdendo espaço nesta semana</span>}
            </div>
          ))}
        </>)}
      </section>

      {capturaAberta && (
        <div className="captura card">
          <strong>Fale ou digite para a Martina</strong>
          <div className="campo">Ex.: ligar para o contador até sexta</div>
          <div className="botoes">
            <button className="btn primario" onClick={() => { setCaptura('pendente'); setCapturaAberta(false); setAba('dia'); }}>Usar o exemplo</button>
            <button className="btn" onClick={() => setCapturaAberta(false)}>Fechar</button>
          </div>
        </div>
      )}
      <button className="fab" aria-label="Capturar por voz ou texto" onClick={() => setCapturaAberta(!capturaAberta)}>+ Martina</button>

      {abertura && (
        <div className="abertura">
          <span className="marca">86400</span>
          <div>
            <p>{FRASES_ABERTURA[diaIdx % 3]}</p>
            <small>{DIAS[diaIdx % 7]} · frase {diaIdx % 3 + 1} de 3, em rodízio</small>
          </div>
          <div className="botoes-abertura">
            <button className="entrar" onClick={() => setAbertura(false)}>Começar o dia</button>
            <button className="outro" onClick={() => setDiaIdx(diaIdx + 1)}>Ver a frase de outro dia</button>
          </div>
        </div>
      )}
      <nav className="tabs">
        {([['dia', 'Meu Dia'], ['matriz', 'Prioriza'], ['equilibrio', 'Equilíbrio']] as const).map(([id, label]) => (
          <button key={id} aria-current={aba === id ? 'page' : undefined} onClick={() => setAba(id)}>{label}</button>
        ))}
      </nav>
    </main>
  );
}
