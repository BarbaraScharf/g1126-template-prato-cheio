# Documento de Projeto — Prato Cheio

*Trabalho 2 · máximo 4 páginas (fora diagramas) · entrega na Aula 10*

## Decisões de projeto
| # | Decisão | Alternativas | Requisito/risco da Análise que a motiva |
|---|---|---|---|
| 1 | Banco: PostgreSQL 16 em Docker em produção; SQLite em memória nos testes (`src/database/db.js`) | SQLite em arquivo; PostgreSQL instalado na máquina; serviço gerenciado (ver ADR-0001) | RNF01 (isolamento do banco), RNF02 (concorrência no aceite) |
| 2 | Acesso ao banco com SQL puro e consultas parametrizadas (`src/repositories/doacoesRepository.js`) | ORM (ver ADR-0002) | RNF02 (prevenção de SQL Injection) |
| 3 | Aceite como `UPDATE ... WHERE status = 'disponivel' ... RETURNING *` | Ler e depois gravar (duas etapas); lock explícito | RNF02 (duas ONGs não aceitam a mesma doação) |
| 4 | Camadas `controllers/` → `services/` → `repositories/` → `database/` | Tudo em um arquivo (como no walking skeleton) | RNF01 e RNF03 (testabilidade e troca de banco) |

## Tabela de trade-offs (uma decisão em detalhe)
| Critério | Alternativa A | Alternativa B |
|---|---|---|

## Diagramas
(contexto + dados ou componentes — em `docs/` ou como imagem)

## ADRs
Ver `docs/adr/`.

## Requisitos não-funcionais
| Requisito | Como afeta o design |
|---|---|

## Requisitos Não Funcionais (RNFs) e Impactos no Projeto

### 1. RNF01 — Portabilidade e Manutenibilidade da Camada de Persistência (Isolamento de Banco de Dados)
* **Descrição:** O sistema deve desacoplar a tecnologia de banco de dados das regras de negócio, permitindo evoluir do SQLite (`node:sqlite`) para o PostgreSQL sem alterar a lógica de domínio ou os contratos da API.
* **Impacto nas decisões de projeto:** 
  * Centralização do acesso ao banco em `src/database/db.js` expondo uma interface padronizada (`query(sql, valores)` que devolve `{ rows, alteradas }`, `migrar()`, `limparBanco()` e `encerrar()`), mantendo a troca para PostgreSQL contida apenas nesse módulo.
  * Adoção do padrão *Repository* em `src/repositories/doacoesRepository.js`, isolando todas as instruções SQL e mantendo as regras de negócio (`src/services/doacoesService.js`) e as rotas (`src/controllers/doacoesController.js`) independentes do SGBD utilizado.
  * Uso de variáveis de ambiente (`DATABASE_FILE` e `DATABASE_URL`) para alternar entre o banco local, o banco em memória dos testes (`:memory:`) e o banco de produção.

### 2. RNF02 — Confiabilidade, Concorrência e Segurança de Dados
* **Descrição:** O sistema deve garantir a integridade do estado das doações mesmo diante de acessos simultâneos (impedindo que duas ONGs aceitem a mesma doação ao mesmo tempo) e proteger o banco contra injeção de SQL (*SQL Injection*) e dados inválidos.
* **Impacto nas decisões de projeto:**
  * **Controle de concorrência atômico:** Em `src/repositories/doacoesRepository.js`, a função `aceitar(id, ong)` usa atualização condicional (`UPDATE doacoes SET status = ?, ong = ? WHERE id = ? AND status = ? RETURNING *`). Se nenhuma linha for atualizada, a função devolve `undefined` e o serviço responde com erro de regra de negócio (400). Assim, duas ONGs não aceitam a mesma doação mesmo com requisições simultâneas. A necessidade de escrita concorrente sem bloqueio de arquivo fundamentou o ADR de migração do SQLite para o PostgreSQL.
  * **Prevenção contra SQL Injection:** Todas as consultas em `src/repositories/doacoesRepository.js` usam *parameterized queries* (`?` com array de valores, traduzidos para `$1, $2…` no PostgreSQL dentro de `query()` em `src/database/db.js`).
  * **Validação de entrada:** As funções em `src/services/doacoesService.js` validam e higienizam (`trim()`) os campos obrigatórios (`tipo`, `quantidade`, `validade`) e a ONG antes de acionar o banco. O controller `src/controllers/doacoesController.js` converte erros de regra em HTTP `400` e doações inexistentes em `404`.

### 3. RNF03 — Testabilidade e Verificabilidade Automatizada (CI)
* **Descrição:** O sistema deve permitir a execução rápida e isolada de testes de integração a cada alteração de código, sem afetar o banco de dados de desenvolvimento e validando a aplicação via Integração Contínua (CI).
* **Impacto nas decisões de projeto:**
  * **Separação entre App e Servidor HTTP:** `src/app.js` exporta `criarApp()` sem abrir porta de rede, enquanto `src/server.js` faz o `listen()`. Isso permite que o `supertest` e o `vitest` testem as rotas HTTP diretamente em memória.
  * **Isolamento de ambiente de teste:** Configuração do `vitest.config.js` com `env: { DATABASE_FILE: ':memory:' }` e uso da função `limparBanco()` em `src/database/db.js` antes de cada teste.
  * **Verificação de saúde para CI:** Implementação da rota `GET /api/saude` em `src/app.js` retornando `{ ok: true }` para validação no pipeline do GitHub Actions.

## Critérios de validação do projeto

## Uso de IA