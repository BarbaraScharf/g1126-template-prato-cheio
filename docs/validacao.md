# Validação — Prato Cheio

*Trabalho 3 · confronto do produto com os critérios de aceite escritos na Unidade 1*

Critérios copiados de `docs/analise.md`, seção "Critérios de aceite". Cada um foi conferido no código (`src/`) e nos testes (`tests/doacoes.test.js`, `tests/refatoracoes.test.js` e `tests/correcoes.test.js`). Resultado de `npm test` nesta iteração: **82 de 82 testes passando**.

| # | Critério de aceite (da Unidade 1) | Atende? | Evidência |
|:--:|---|:--:|---|
| 1 | **H1 · Publicação com sucesso:** dado que o doador preencheu tipo, quantidade e validade, quando confirma, então a doação aparece na lista com status `disponivel` | sim | Teste "mostra a doação publicada na lista de disponíveis" (`tests/doacoes.test.js`). |
| 2 | **H1 · Campo obrigatório ausente:** dado que falta tipo, quantidade ou validade, quando tenta publicar, então o sistema impede e indica os campos faltantes | sim | Teste "recusa doação sem os campos obrigatórios" (mensagem cita `quantidade` e `validade`). Regra em `validarCamposObrigatorios` (`src/services/doacoesService.js`). |
| 3 | **H1 · Quantidade vazia ou só espaços:** dado que a quantidade está vazia ou só tem espaços, quando tenta publicar, então o sistema rejeita com mensagem de erro | sim | `validarCamposObrigatorios` faz `trim()` antes de checar. Testado no nível de função com `quantidade: ''` em `tests/refatoracoes.test.js`. Não há teste de API específico para espaços. |
| 4 | **H2 · Lista com doações:** dado que há doações disponíveis, quando a ONG acessa a lista, então o sistema exibe tipo, quantidade e doador | parcial | Tipo e quantidade aparecem em `GET /api/doacoes`. **Doador não aparece**, porque a tabela `doacoes` não tem campo de doador. Ver "Critérios que não atendem". |
| 5 | **H2 · Lista vazia:** dado que não há doações disponíveis, quando a ONG acessa a lista, então retorna lista vazia | sim | Teste "retorna lista vazia quando não há doações disponíveis". |
| 6 | **H2 · Doação aceita sai da lista:** dado que uma doação foi aceita, quando qualquer ONG acessa a lista, então ela não aparece | sim | Teste "remove a doação da lista de disponíveis depois de aceita". |
| 7 | **H3 · Aceite com sucesso:** dado que a doação está `disponivel`, quando a ONG confirma, então o status vira `aceita` e o campo `ong` registra quem aceitou | sim | Teste "marca a doação como aceita pela ONG". Atualização em `aceitar` (`src/repositories/doacoesRepository.js`). |
| 8 | **H3 · Já aceita por outra ONG:** dado que outra ONG já aceitou, quando uma segunda tenta aceitar, então retorna erro 400 informando que não está mais disponível | sim, com ressalva | Teste "recusa aceitar uma doação que já foi aceita por outra ONG" (sequencial) e teste "com duas ONGs aceitando ao mesmo tempo, só uma recebe sucesso" (`tests/correcoes.test.js`, requisições disparadas com `Promise.all`). A proteção está no `UPDATE ... WHERE status = 'disponivel'`. |

## Critérios que não atendem — por quê

**Critério 4 (parcial): doador na lista de doações disponíveis.**
O sistema mostra tipo e quantidade, mas não mostra quem doou, porque a tabela `doacoes` não tem campo para o doador. O campo `ong` guarda quem aceitou, não quem doou. Para atender por completo seria preciso: incluir um campo `doador` na tabela (com migração), pedir o nome do doador no formulário de publicação (H1) e devolvê-lo em `GET /api/doacoes`. Não foi feito nesta iteração.

**Ressalva no critério 8.** O teste de concorrência dispara duas requisições ao mesmo tempo contra a mesma aplicação, mas tudo roda em um único processo com SQLite em memória. Ele mostra que a regra de uma única ONG vencedora se mantém, mas não simula dois processos acessando o mesmo banco PostgreSQL. Essa parte fica como limitação registrada.

## Mudanças de critério ao longo do semestre

- **Quantidade só aceita número** (inteiro ou decimal, maior que zero). A análise não previa isso. Foi acrescentado porque valores como "5 kg" deixavam a lista sem padrão. Hoje `"5 kg"` e `"0"` são recusados.
- **Tipo sem dígitos.** Também não estava na análise. `"Arroz123"` é recusado. Nesta iteração, tipo que não é texto (por exemplo, `123`) passou a ser recusado com mensagem clara, em vez do erro técnico que aparecia antes.
- **Validade precisa ser data real e não passada.** A análise dizia apenas "preenchida". Datas inexistentes (como 2027-02-30) e datas passadas são recusadas.
- **Filtro por tipo ignora espaços** em volta do valor. A análise não tratava isso; foi corrigido após o teste "ignora espaços" falhar em uma leitura do código.

## Uso de IA

Esta validação foi redigida com apoio do Claude (Anthropic). A IA leu `docs/analise.md`, `docs/projeto.md`, `src/` e `tests/` e montou a tabela de critérios e as evidências. Também sugeriu as correções de filtro, de tipo não textual e o teste de concorrência. Os critérios e as evidências foram conferidos rodando `npm test` (82 testes passando).

[Antes de entregar: o grupo deve conferir a tabela e abrir os arquivos citados, para que a declaração de uso de IA reflita o trabalho de vocês.]