# Resumo: integração de software

*N3 · pesquisa do grupo sobre CI, Pull Request, merge, conflito e teste de integração, com exemplos do próprio Prato Cheio.*

---

## Integração Contínua (CI)

Integração Contínua é integrar o código de todo mundo na branch principal com frequência, e a cada integração rodar uma verificação automática. Se alguém quebrar alguma coisa, o erro aparece na hora, não semanas depois.

**No Prato Cheio:** o arquivo `.github/workflows/ci.yml` roda no GitHub Actions a cada push na `main` e a cada Pull Request. Ele:

1. sobe um PostgreSQL 16 só para o teste;
2. instala as dependências (`npm ci`);
3. roda os testes (`npm test`) nesse PostgreSQL, porque o CI define a variável `DATABASE_URL`;
4. sobe a aplicação e chama `GET /api/saude`. Se não responder, o CI falha.

Exemplo real: em 29/10 o CI ficou vermelho várias vezes seguidas. A regra da quantidade tinha mudado para aceitar só número, e a rota de cancelar tinha mudado de `DELETE /api/doacoes/:id` para `POST /api/doacoes/:id/cancelar`, mas os testes ainda usavam o jeito antigo. O CI mostrou que a `main` estava quebrada, e só ficou verde de novo depois que os testes foram atualizados.

---

## Pull Request (PR)

Um Pull Request é um pedido para juntar um branch na `main`. Em vez de mexer direto na `main`, a pessoa trabalha num branch próprio e abre o PR. Outra pessoa lê o que mudou, confere se o CI está verde e aprova ou pede ajustes.

**Para que serve:** ninguém coloca código na `main` sem outra pessoa ver, e fica registrado o que mudou, quem fez e por quê.

**No Prato Cheio:** a maior parte das entregas entrou por PR (até agora, do #1 ao #16). Alguns commits foram direto na `main` sem revisão, e na N3 combinamos que isso não acontece mais. Cada PR segue o modelo de `.github/pull_request_template.md`: o que o PR faz, como verificar, checklist e uso de IA.

Cuidado que aprendemos: o nosso repositório é um fork do repositório do professor (`CatolicaSC-EngSoft`). Ao abrir o PR, o GitHub às vezes sugere o repositório do professor como base. A base certa é sempre `BarbaraScharf/g1126-template-prato-cheio`, na `main`.

---

## Merge

Merge é juntar as mudanças de um branch em outro. Quando o PR é aprovado, o botão **Merge pull request** leva os commits do branch para a `main` e cria um commit de merge, que fica no histórico.

**No Prato Cheio:** o histórico da `main` mostra os merges de cada entrega, por exemplo "Merge pull request #14 from BarbaraScharf/refactor/erros-tipados-validacoes".

---

## Conflito

Conflito acontece quando duas pessoas mudam a mesma parte do mesmo arquivo em branches diferentes. O git não sabe qual versão manter e para o merge até alguém decidir.

O arquivo fica com marcações assim:

```
<<<<<<< HEAD
versão que está na main
=======
versão que veio do branch
>>>>>>> nome-do-branch
```

Para resolver, alguém lê as duas versões, escolhe o que fica (às vezes um pouco de cada), apaga as marcações, roda os testes e faz o commit.

**No Prato Cheio:** tivemos conflito quando o branch `entrega-2` foi juntado com a `main`. A `main` já tinha a estrutura nova (`controllers/`, `services/`, `repositories/`) e o `entrega-2` ainda mexia nos arquivos antigos, então `src/app.js` e `tests/doacoes.test.js` entraram em conflito. A solução foi manter a estrutura nova e encaixar as histórias H4 e H5 dentro dela.

Como evitar: puxar a `main` antes de começar (`git pull`), fazer PRs pequenos e combinar quem mexe em qual arquivo.

---

## Teste de integração

Um teste unitário testa uma peça sozinha, por exemplo só a função que valida a quantidade. Um teste de integração testa várias peças funcionando juntas.

**No Prato Cheio:** os testes em `tests/doacoes.test.js` são de integração. Cada teste faz uma requisição HTTP de verdade com o `supertest`, que passa pela rota (controller), pela regra de negócio (service), pelo acesso ao banco (repository) e pelo banco. Exemplo: publicar uma doação, aceitar e depois conferir que ela sumiu da lista de disponíveis.

Já parte de `tests/refatoracoes.test.js` é unitária: chama direto funções como `validarQuantidade` e `validarValidade`, sem servidor e sem banco.

Qual banco os testes usam: até o PR #16 os testes sempre rodavam em SQLite em memória, então passar no CI não provava a integração com o PostgreSQL. Agora o `vitest.config.js` decide pelo ambiente:

- **com `DATABASE_URL`** (o CI define): os testes rodam no PostgreSQL de verdade;
- **sem `DATABASE_URL`** (no computador de cada um, sem Docker): continuam no SQLite em memória.

Também foi preciso desligar o paralelismo entre arquivos de teste (`fileParallelism: false`). Cada arquivo apaga a tabela antes dos testes. No SQLite em memória cada arquivo tinha o seu próprio banco, mas no PostgreSQL o banco é um só, e um arquivo apagaria os dados do outro no meio do teste.

---

## Como isso se aplica ao nosso fluxo

1. Puxar a `main` atualizada.
2. Criar um branch para a sua parte.
3. Fazer a mudança e rodar `npm test`.
4. Enviar o branch e abrir o PR com base em `BarbaraScharf/...` na `main`.
5. Esperar o CI ficar verde.
6. Outra pessoa revisa e aprova.
7. Merge.
