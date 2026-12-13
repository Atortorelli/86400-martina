# 86400 · Martina

## Abrir no navegador, sem instalar nada

No GitHub, clique em **Code → Codespaces → Create codespace on main**. O ambiente instala tudo e abre o protótipo sozinho numa aba de pré-visualização. Fica privado, só para você.

Protótipo da Martina, a assistente do **86400 — Matriz do Tempo**. A Martina é a única voz para o usuário e coordena cinco especialistas internos: Triagem, Prioridades, Agenda, Acompanhamentos e Equilíbrio.

Especificação completa (Claude Doc): https://claude.ai/artifact/PZa8xVBtaxNW9knVZS5FrP

## Rodar

```bash
npm install
npm run dev     # protótipo web em http://localhost:5173
npm test        # regras de negócio (vitest)
```

O protótipo segue o fluxo de teste: resumo da manhã, e-mail da Beatriz, proposta única (pendência + tarefa no Q1 + bloco na agenda), imprevisto que bate com um hábito fixo e a decisão do usuário. O seletor no topo troca o perfil (Executiva, Parceira, Leve). Todos os dados são de exemplo.

## Estrutura

| Arquivo | Especialista | O que faz |
| --- | --- | --- |
| `src/core/triagem.ts` | Triagem | Regra inicial: última mensagem como referência, Pendências com período de revisão, Arquivo quando encerrado |
| `src/core/matriz.ts` | Prioridades | Quadrante sugerido com motivo; mudança por prazo (Q3→Q2 a 7 dias, Q2→Q1 a 3 dias, Q4 nunca); detector de adiamento |
| `src/core/revisao.ts` | Acompanhamentos | Períodos Imediato (24 h), Pequeno (48 h), Intermediário (72 h) em dias úteis, sem passar do prazo |
| `src/core/agenda.ts` | Agenda | Monta o dia pelas 4 premissas (hábitos, compromissos, tarefas, imprevistos); conflito com hábito fixo vira decisão do usuário |
| `src/core/equilibrio.ts` | Equilíbrio | Planejado × realizado nas 5 áreas, alerta abaixo de 70%, linha de histórico |
| `src/core/martina.ts` | Martina | Junta os especialistas numa proposta única e fala no perfil escolhido |
| `src/core/core.test.ts` | — | Testes das regras acima |

As regras ficam em funções puras, sem IA, de propósito: são a referência do comportamento esperado e servem de "ferramentas" para os agentes quando a API do Claude entrar.

## Próximos passos

1. Integrar a API do Claude: a Martina como agente coordenadora (Claude Opus 5.5) e os especialistas chamando estas funções como ferramentas. Ponto de partida para testes: Haiku 5.5 em Triagem, Prioridades e Acompanhamentos; Sonnet 5.5 em Agenda e Equilíbrio. Medir acerto e custo com o fluxo do e-mail da Beatriz antes de decidir.
2. Conectar Outlook e Google Agenda (leitura de compromissos, gravação de blocos só após confirmação).
3. Persistir regras editáveis e histórico.
4. Feriados no cálculo de dias úteis.
