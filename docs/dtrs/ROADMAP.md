# DTRS — Roadmap com gates

Todas as fases dependem de solicitação explícita. Fase 1 autorizada e entregue
com infraestrutura offline e fixtures, sem carga nova de bases reais. A Fase 2
continua condicionada à revisão e nova solicitação. O relatório detalhado e as
pendências das fontes ficam no repositório privado, docs/PHASE-1-REPORT.md.
Foundation concluída para revisão humana no repositório irmão `../dtrs-core`,
autorizado pelo titular. Contratos públicos e comportamento legado preservados.
O Master Prompt v2.0 fornecido pelo titular é a referência funcional; esta lista
resume gates e não autoriza execução automática.

| Fase                    | Entrega e critério de aceite                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0, fronteira pública    | DTOs versionados, normalização determinística, autorização antes da leitura, hashes e testes sem serviços externos. Núcleo privado pendente de checkout autorizado.                                                                                                                                                                                                                                                 |
| 1, conhecimento         | Verificar URLs, termos e contratos oficiais de Rules, rulings, Oracle/MTGJSON, Spellbook e Commander. Manifestos, snapshots raw, IDs preservados, hierarquia das regras, proveniência. Fixtures locais provam importação idempotente, publicação atômica, rollback e falha visível. Sem rede por análise.                                                                                                           |
| 2, DET e legalidade     | AST/DSL tipada e parser contextual por habilidade, propriedades separadas de custos/eventos/efeitos. Casos positivos e negativos com snapshots atuais de Psychosis Crawler, Kruphix, Nyxbloom Ancient, Helix Pinnacle, Reassembling Skeleton, Ashnod's Altar, Blood Artist, Sidar Jabari, Worthy Knight, Cavalier of Night, Lae'zel e Background. Regras ausentes retornam unknown; companion e limites explícitos. |
| 3A, DEIM                | Regras esparsas direcionadas, predicados tipados e evidências. Testar assimetria, conflitos condicionais, ausência de regra, custos/alvos/zonas, deduplicação e limites de busca. Sem nota de produção.                                                                                                                                                                                                             |
| 3B, combos e hipergrafo | Multiconjuntos, zonas, alternativas/features e variantes equivalentes. Lista completa não implica executabilidade; recurso ilimitado não implica vitória. Truncamento reportado.                                                                                                                                                                                                                                    |
| 3C, agregação e DCC     | Definir grupos, atribuição de evidência, denominadores, aplicabilidade e cobertura antes do cálculo. Testar saturação, redundância vs dependência conjunta, essenciais com poucas arestas e contribuição contextual controlada de Sol Ring. Sem pesos aprovados, null.                                                                                                                                              |
| 3D, contrafactuais      | V independente de DCC, objetivos congelados, ablação interna sem nota pública de deck ilegal e substituições com tamanho/legalidade preservados. Cache e orçamento explícitos.                                                                                                                                                                                                                                      |
| 3E, opcional            | Lift, Shapley e busca de ciclos cada um exige autorização e orçamento próprios. Corpus legítimo, unknown sem amostra; ciclos exigem prova dos custos/restauração antes de afirmar loop.                                                                                                                                                                                                                             |
| 4, rating               | Rubrica por dimensão com unidade, direção, denominador, transformação, metas e ausência de dados. DQS separado de DPS, legalidade e bracket. Testes de limites, cobertura, monotonicidade aplicável e pesos omitidos explícitos. Nenhuma conversão direta para powerLevel.                                                                                                                                          |
| 5, probabilidade        | Hipergeométrica numericamente estável com valores conhecidos e biblioteca excluindo comandantes. Simulação opcional seeded, comparação analítica simples, políticas/erro e orçamento explícitos; cancelamento e benchmark antes de uso pesado.                                                                                                                                                                      |
| 6, integração           | Reusar require e cartas sem imagens. Rotas/schema/OpenAPI, isolamento entre usuários, erros, XSS e estados incompletos. Cache canônico invalida por versão/conteúdo; persistência somente se necessária com migração aditiva. Manter nota manual e legado.                                                                                                                                                          |
| 6, pool futuro          | Somente depois de núcleo calibrado e aprovado: auditar alocação física vs inclusão em lista, sem usar DeckOwnedCard como disponibilidade ou movimentar cartas automaticamente.                                                                                                                                                                                                                                      |
| 7, validação            | Documentação metodológica privada e fontes/notices, decks exatos do titular, snapshots e rubricas congelados, critérios definidos previamente, calibração separada de teste, sensibilidade/ablação, cobertura e falsos positivos, benchmarks. Piloto não comprova validade científica.                                                                                                                              |

## Pendências para o próximo trabalho

1. Revisar a Foundation do núcleo independente: destino e licença proprietária
   autorizados, repositório local sem remotos. Confirmar guarda/backup e política
   de evolução dos contratos antes de integração ativa no app.
2. Fase 1 exige solicitação explícita após revisão humana. Verificar fontes/termos,
   definir manifestos de proveniência, conflitos e fixtures de idempotência/rollback
   antes das importações. Não iniciar importações implicitamente.
3. Nas fases pertinentes, confirmar fontes/termos atuais e receber listas exatas
   Sidar Jabari/Cavaleiros e Lae'zel + Background/Mestre Cuca e objetivos declarados.
4. Aprovar rubricas, parâmetros e critérios de validação antes de notas públicas.

IA generativa, embeddings, publicação e recomendações de coleção não integram
esta execução nem são dependências das fases 0–7.
