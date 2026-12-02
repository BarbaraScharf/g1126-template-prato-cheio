# Cenários de teste manual

Testes manuais do fluxo de doações do Prato Cheio, feitos pela tela em http://localhost:3000.

## Antes de começar

1. Suba o banco com `docker compose up -d` e espere o container prato-cheio-postgres ficar healthy.
2. Rode `npm run db:migrar` e depois `npm start`.
3. Abra http://localhost:3000 no navegador.

Como ver o status: na tela cada status aparece com um rótulo. O status disponivel aparece como Disponível, aceita aparece como Aguardando Retirada e concluida aparece como Retirada Concluída. Para ver o valor exato do status, abra http://localhost:3000/api/doacoes (doações disponíveis) ou http://localhost:3000/api/doacoes/aceitas (doações aceitas e concluídas).

Observação: o campo Quantidade só aceita números, inteiros ou decimais com ponto. Use "10", não "10 kg". Com "10 kg" aparece a mensagem "A quantidade deve ser informada apenas com números (ex: 15, 8.5)" e a doação não é publicada.

## Cenário 1: publicar, aceitar e concluir uma doação

Objetivo: verificar o caminho completo de uma doação, desde a publicação pelo doador até a ONG confirmar a retirada.

Passos:

1. Em Publicar Nova Doação, preencha Alimento ou Refeição com "Marmitas Prontas" (ou clique em + Marmitas), Quantidade com "10" e Validade Limite com uma data a partir de hoje (ex: 16/12/2026).
2. Clique em Publicar Doação.
3. Na aba Disponíveis, clique em Aceitar Doação no cartão da doação, digite "Mesa Solidária" em Nome da ONG e clique em Confirmar Reserva.
4. Na aba Reservadas / Concluídas (ONGs), clique em Confirmar Retirada no cartão da doação.

Resultado esperado:

Depois de publicar, aparece a mensagem "Doação publicada com sucesso!" e a doação fica na aba Disponíveis com o rótulo Disponível, que corresponde ao status disponivel.

Depois de aceitar, aparece a mensagem "Reservada para Mesa Solidária! Confira na aba Reservadas." A doação sai de Disponíveis e vai para a aba Reservadas / Concluídas (ONGs) com o rótulo Aguardando Retirada, que corresponde ao status aceita, e a indicação "ONG: Mesa Solidária".

Depois de concluir, aparece a mensagem "Retirada confirmada com sucesso!" e o cartão mostra Retirada Concluída e Entregue. Na consulta ao banco (passo 6 do cenário 2), a doação aparece com status concluida e ong Mesa Solidária.

Resultado obtido: a doação #1, Marmitas Prontas, quantidade 10, validade 16/12/2026, foi publicada com a mensagem "Doação publicada com sucesso!" e apareceu na aba Disponíveis com o rótulo Disponível. Depois de aceita, apareceu na aba Reservadas / Concluídas (ONGs) com os rótulos Aguardando Retirada e "ONG: Mesa Solidária", e o topo da tela passou a mostrar 0 disponíveis. Depois de concluída, apareceu a mensagem "Retirada confirmada com sucesso!" e o cartão passou a mostrar Retirada Concluída, "ONG: Mesa Solidária" e Entregue. No banco, a doação 1 está com status concluida e ong Mesa Solidária (ver a consulta do passo 6 do cenário 2).

Evidência:

![Doação publicada, status disponivel](evidencias/cenario1-1-publicada.png)

![Doação aceita pela Mesa Solidária, aba Reservadas](evidencias/cenario1-2-aceita.png)

![Retirada concluída, status concluida](evidencias/cenario1-3-concluida.png)

## Cenário 2 (erro): tentar aceitar uma doação cancelada

Objetivo: verificar que uma ONG não consegue aceitar uma doação que o doador já cancelou, mesmo quando a tela dela ainda mostra a doação como disponível.

Passos:

1. Na aba já aberta em http://localhost:3000 (aba A), publique uma doação com Alimento ou Refeição "Pães e Padaria", Quantidade "25" e uma validade a partir de hoje. Anote o número do cartão (ex: #2).
2. Abra uma nova aba (aba B) em http://localhost:3000.
3. Na aba B, clique em Aceitar Doação no cartão da doação e digite "Mesa Solidária" em Nome da ONG, sem confirmar.
4. Na aba A, clique em Cancelar no cartão da doação.
5. Volte na aba B e clique em Confirmar Reserva.
6. Para conferir o status no banco, rode no terminal: `docker exec prato-cheio-postgres psql -U pratocheio -d pratocheio -c "SELECT id, tipo, quantidade, status, ong FROM doacoes ORDER BY id;"`
7. Para conferir o código HTTP, envie pelo terminal (Git Bash) o mesmo pedido de aceite, trocando 2 pelo número anotado no passo 1: `curl -s -X POST http://localhost:3000/api/doacoes/2/aceitar -H "Content-Type: application/json" -d '{"ong":"Mesa Solidária"}' -w '\nHTTP %{http_code}\n'`

Resultado esperado:

Depois de cancelar, aparece na aba A a mensagem "Doação cancelada pelo doador." e a doação some da aba Disponíveis.

Ao clicar em Confirmar Reserva na aba B, o sistema recusa a reserva e mostra a mensagem de erro "Doação não está mais disponível". O POST em /api/doacoes/2/aceitar responde HTTP 400 com o corpo {"erro":"Doação não está mais disponível"}.

A doação continua cancelada: a consulta ao banco mostra o status "cancelada".

Resultado obtido: depois do cancelamento na aba A apareceu a mensagem "Doação cancelada pelo doador." e a aba Disponíveis ficou vazia, com o aviso "Nenhum registo encontrado nesta aba". Na aba B, que ainda mostrava a doação #2 (Pães e Padaria, 25) como Disponível, a tentativa de reservar para Mesa Solidária foi recusada com a mensagem de erro "Doação não está mais disponível", e a janela de reserva continuou aberta.

Consulta ao banco (passo 6):

```text
 id |       tipo       | quantidade |  status   |      ong       
----+------------------+------------+-----------+----------------
  1 | Marmitas Prontas | 10         | concluida | Mesa Solidária
  2 | Pães e Padaria   | 25         | cancelada | 
(2 rows)
```

POST de aceite pelo terminal (passo 7):

```text
{"erro":"Doação não está mais disponível"}
HTTP 400
```

Depois do POST, a consulta SELECT id, status, ong FROM doacoes WHERE id = 2 mostrou que a doação continuou cancelada:

```text
 id |  status   | ong 
----+-----------+-----
  2 | cancelada | 
(1 row)
```

Evidência:

![Doação cancelada pelo doador](evidencias/cenario2-1-cancelada.png)

![Erro ao aceitar a doação cancelada](evidencias/cenario2-2-erro-aceitar.png)
