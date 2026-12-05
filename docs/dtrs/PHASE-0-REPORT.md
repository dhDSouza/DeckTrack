# Fase 0 — Auditoria e relatório de execução

Data: 2026-12-05 (America/Sao_Paulo).

Nota histórica: este relatório registra a execução inicial, anterior à autorização
do núcleo privado. Na continuação autorizada, `../dtrs-core` foi criado como
repositório independente. O bloqueio de localização foi resolvido; consulte o
ADR-0001 atualizado e o relatório privado `../dtrs-core/docs/PHASE-0-FOUNDATION-REPORT.md`.
Os resultados abaixo são preservados como ocorreram na execução inicial.

## Auditoria antes das edições

Checkout: `MTG Project/DeckTrack`, versão 1.1.0. `git status --short` inicialmente
vazio. Nenhum AGENTS.md encontrado no projeto ou nos diretórios ancestrais
consultados. Nenhum checkout privado identificado no workspace disponível.
Não foi consultada a visibilidade do remoto por rede.

Inspecionados package.json, tsconfig, entidades Cards/Deck/DeckCard/UserCard/
DeckOwnedCard/DeckVersion/Activity, DeckService, DeckCollection, catálogo e
importadores, configuração do datasource, repositórios, rotas e testes reais.

| Contexto do prompt                               | Evidência no checkout e consequência                                                                                                                                                            |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node 24, TS strict/nodenext, CommonJS            | Confirmado; Node instalado v24.15.0. Engine >=24 <25. TypeScript ^5.9.3; @types/node ^26.6.6 diverge da major do runtime, sem alteração nesta fase.                                             |
| Express 5, TypeORM 1.1, PostgreSQL, Zod, OpenAPI | Confirmado em manifestos e código. Nenhuma dependência modificada.                                                                                                                              |
| Test runner                                      | npm test compila e executa tests/*.test.cjs. Scripts *.integration.cjs ficam fora desse comando e dependem de PostgreSQL.                                                                       |
| Frontend estático modular                        | Confirmadas funções compute, suggestPower, render e mount em public/deck-stats.js; nenhuma mudança no painel ou nota manual.                                                                    |
| Catálogo por Oracle/hash e UUID estável          | Confirmados scripts/catalog-data.cjs e upsert de src/catalog.ts. Normalização não altera catálogo nem IDs.                                                                                      |
| Semântica incompleta                             | CardMetadata não possui layout/subtypes. Importador substitui texto/custo ausente por vazio e usa mana value da primeira face. Adaptador não corrige o legado nem presume completude semântica. |
| Imagens                                          | update-images usa Oracle Cards para índice de imagens; isso não representa importação semântica DTRS.                                                                                           |
| Autorização/imagens                              | require filtra id/userId e devolve 404; get decora imagens. Porta futura exige require antes de readEntries e usa cartas cruas.                                                                 |
| Posse física                                     | DeckOwnedCard retém créditos históricos; setCard só registra posse quando solicitado. Inclusão na lista não prova alocação física. Nenhuma recomendação/pool implementada.                      |
| Persistência                                     | Migrations SQL 001–006 presentes; synchronize desabilitado somente quando NODE_ENV=production. Nenhuma mudança em banco ou migrations.                                                          |
| Licença e isolamento                             | LICENSE MIT preservada; package private não prova privacidade do repositório. Núcleo proprietário não criado; destino candidato documentado no ADR.                                             |

## Arquivos entregues

- `src/services/dtrs/contracts.ts`: contratos públicos versionados e porta do
  futuro pacote privado; estruturas semânticas explicitamente planejadas.
- `src/services/dtrs/adapter.ts`: projeção de cartas cruas, normalização,
  invariantes de entrada, JSON canônico, SHA-256 e porta de leitura autorizada.
- `tests/dtrs.test.cjs`: cinco testes de fronteira, sem rede, banco ou núcleo.
- `docs/dtrs/ADR-0001.md`: isolamento, destino pendente e integração futura.
- `docs/dtrs/SPECIFICATION.md`: campos calculados vs planejados, invariantes e limites.
- `docs/dtrs/ROADMAP.md`: fases/subfases futuras com gates e aceite.
- `docs/dtrs/PHASE-0-REPORT.md`: esta auditoria e resultados reais.

## Verificação

- `npm test`: tentativa inicial bloqueada pela ExecutionPolicy do PowerShell
  para npm.ps1. Não houve alteração na política; usado npm.cmd.
- `npm.cmd test` antes das edições: build passou, 61 testes passaram, zero falhas.
- `npm.cmd run build` após implementação: passou.
- `node --test tests/dtrs.test.cjs`: cinco testes passaram, zero falhas.
- `npm.cmd run lint`: passou; o script existente verifica apenas public/.
- `npm.cmd test` ao final: build passou, 66 testes passaram, zero falhas,
  zero testes ignorados (61 existentes + cinco novos).
- Prettier local aplicado somente aos arquivos novos.

Os testes novos verificam DTO/hash idênticos sob permutação, nenhuma mutação,
distinção entre zero e unknown, IDs/quantidades/comandantes, rejeição de dados
inválidos/duplicados, serialização JSON sem perda e autorização antes da leitura.
Não há resultado analítico para testar ou validar cientificamente nesta etapa.

Integrações PostgreSQL não foram executadas: não há alteração em rotas, banco ou
fluxos ativos, e os scripts existentes criam dados de teste e inicializam o
datasource. A validação desta fronteira usa porta simulada. Não foram executados
imports, rede de fontes, simulações, publicação ou deploy.

## Revisão humana e próximo passo

O núcleo privado permanece bloqueado por ausência de checkout autorizado,
conforme o gate do prompt. O titular deverá indicar o destino e a política de
licença/visibilidade antes de implementá-lo. Os contratos DET/DEIM/hipergrafo
ainda precisam especialização e validação semântica nas fases correspondentes.
Nenhum score, configuração de pesos, regra de legalidade ou bracket foi produzido.

Esta execução termina na fronteira pública da Fase 0. O próximo trabalho depende
de solicitação explícita; a Fase 1 não foi iniciada.
