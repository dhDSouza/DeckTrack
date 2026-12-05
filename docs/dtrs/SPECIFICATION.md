# DTRS — Contratos públicos da Fase 0

Status: experimental, pré-implementação do algoritmo. Contrato `0.1.0`.
Fronteira pública e adaptador preservados. A continuação autorizada da Foundation
criou o núcleo local independente em `../dtrs-core`, conforme [ADR-0001](ADR-0001.md).
O relatório inicial descreve a execução anterior, quando o destino ainda era pendente.

## Entrega executável

`contracts.ts` define CardInput, DeckInput, KnowledgeSnapshot, AnalysisOptions,
AnalysisRequest/Result, CoverageReport, MetricResult e a interface injetável
DtrsCore. EffectProfile (DET), InteractionRule (DEIM), InteractionEvidence,
StrategicEngine, ComboEvidence, CardContribution e ScoringConfig são contratos
**planejados**: nenhuma análise semântica é produzida nesta fase. Os campos
Json dessas estruturas são pontos de extensão a substituir por AST/DSL tipada
nas fases correspondentes. Não são regras executáveis nem schemas de runtime.

`adapter.ts` calcula apenas o DTO de entrada normalizado, completude observável,
JSON canônico e SHA-256. Não calcula legalidade, métricas, sinergia, qualidade,
poder, bracket, contribuições ou cobertura analítica. Não fornece analyze().
O núcleo Foundation agora implementa DtrsCore por factory injetável, sem ligação
ao app: Commander retorna not_implemented com legalidade unknown, notas e bracket
null; outros formatos retornam unsupported. A normalização aceita esses decks para transporte sem
atribuir suporte analítico; decks incompletos continuam permitidos.

## Invariantes da fronteira

- Quantidade: inteiro seguro positivo; commander: boolean; mana value: finito
  não negativo ou null. Zero é um valor conhecido, não substituto de unknown.
- IDs existentes são preservados em catalogId. ID lógico usa externalId Oracle
  quando disponível e `catalog:<UUID>` nos demais casos. Nunca resolve por nome.
- IDs duplicados (lógicos ou de catálogo) e faces sem identificação única são
  rejeitados, sem agregação silenciosa de snapshots divergentes.
- Entradas ordenadas por ID lógico; faces por side; conjuntos de tipos/identidade
  deduplicados e ordenados por comparação de strings sem locale. Objetos têm
  chaves ordenadas no serializador. Demais arrays mantêm ordem semântica.
- Texto Oracle e nomes não são reescritos. Apenas formato e declaração de
  objetivo/arquétipo têm espaços externos removidos; formato vai para minúsculas.
- Ausência é null. Array vazio explicitamente fornecido pode ser known_empty;
  faces vazias não atestam ausência de faces. Texto/custo vazio legado é unknown,
  pois o importador já perdeu a distinção entre vazio legítimo e ausente.
  Campos agregados não substituem dados por face. Na Fase 1, metadata.knowledge
  pode fornecer layout/subtipos, texto vazio conhecido e valores por face; dados
  antigos permanecem desconhecidos onde a informação foi perdida. O valor da
  carta enriquecido é fonte separado do valor legado usado na interface.
- A completude é de campos transportados, não confiança de interpretação.
  Legalities é apenas dado bruto; não equivale à verificação de legalidade.
- Entrada não é mutada; saídas não compartilham arrays/objetos de metadata.
- Serialização rejeita undefined, números não finitos, BigInt, funções, ciclos,
  símbolos e objetos especiais (por exemplo Date). Getters/toJSON não são
  executados; propriedades não enumeráveis e extras em arrays são rejeitadas.
  Testes entre projetos comprovam paridade para valores válidos e inválidos.
  DTOs são JSON simples; contrato público 0.1.0 e hash preservados.

## Invariantes planejadas do núcleo

Cada métrica terá valor nullable, unidade, versão, status, evidências, hipóteses,
cobertura e limitações. Quality/power/bracket permanecem null sem avaliação;
legalidade unknown para regras não implementadas. DQS e DPS são separados;
nota manual não é insumo. Unknown não pode ser convertido em zero.

Evidências guardam IDs, face, trecho/padrão, condições, versão do classificador
e referências verificadas quando aplicáveis. Contribuições registram componentes,
pesos realmente aplicados, penalidade e denominador. Configuração terá pesos
não negativos, soma aplicável positiva, limiar de cobertura em [0,1] e penalidade
não negativa. DEIM terá peso em [-1,1] e fatores conhecidos em [0,1]. Essas
restrições semânticas exigirão validadores no núcleo privado; os tipos públicos
não fingem garantir intervalos numéricos. Não há configuração aprovada ou pesos
de produção nesta entrega.

Snapshots são referências versionadas com SHA-256, null quando indisponíveis.
As ferramentas offline privadas da Fase 1 implementam manifestos com origem,
licença/pendência, data efetiva, versão de parser e hash, com carga restrita a
fixtures autorizadas. Resultado determinístico não contém timestamps voláteis.
Versionamento de contrato é independente de versão do algoritmo e do prompt.

## Limites

Os testes públicos verificam identidade do DTO e hash em permutações de
entradas/faces/conjuntos/chaves. Os testes privados da Foundation agora verificam
também identidade de AnalysisResult de indisponibilidade, invariantes e compatibilidade
bidirecional dos contratos. Nenhum resultado de rating é gerado. A contagem data
privada mede apenas estados informados para nove campos por carta distinta,
sem validar completude Oracle; classificação e dimensões têm known null.
Não há pretensão de validação científica, motor
integral de regras ou licença sobre fontes externas. Listas reais do titular não
foram fornecidas e não foram inventadas. A especificação interna detalhada e os
documentos metodológicos da Fase 7 pertencem ao checkout privado independente.
