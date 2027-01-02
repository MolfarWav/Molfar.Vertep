<!-- source: b64952e175d8 -->
# Um modelo neste computador

O Molfar Vertep pode baixar um modelo de texto pequeno e executá-lo no seu próprio computador. É grátis, funciona sem internet depois do download, e o texto nunca sai do computador. Também é mais fraco e mais lento que um modelo na nuvem, então dê a ele tarefas pequenas. Se as suas conexões atendem bem, você não precisa dele.

## Baixar um

Abra Configurações, "Conexões e modelos", "Neste computador (opcional)" e pressione "Mostrar os modelos". Há três grupos:

- **Modelos leves**: perguntas sobre o aplicativo, classificação, notas curtas.
- **Modelos médios**: também pequenas edições e preencher campos a partir de um texto.
- **Modelos potentes**: textos mais longos e pedidos mais difíceis, em um computador com muita memória.

Cada cartão mostra o tamanho do download e quanta memória o modelo precisa. A memória é uma estimativa nossa, não uma medição. Se o seu computador tiver pouca, o cartão avisa e indica um modelo mais leve. "Detalhes" mostra a licença, de onde vem o arquivo e o que a editora diz sobre ele.

Pressione "Baixar". Com o primeiro modelo, o motor também baixa o llama.cpp, o programa que o executa. Você pode fechar a janela: o download continua, e um interrompido segue de onde parou. Cada arquivo é verificado antes do uso.

## Testar

"Testar" faz ao modelo duas perguntas curtas, em inglês e em ucraniano, e mostra quantos detalhes estavam certos, quanto demorou a primeira palavra, a velocidade e a memória. Isso é medido no seu computador. Se o modelo não respondeu na forma pedida, não dê tarefas a ele.

## Dar tarefas

"Tarefas neste dispositivo" diz o que o modelo faz aqui:

- **Molfar: Quick answer (resposta rápida)** e **Molfar: Assistant (assistente)**: esses dois modos do Molfar usam o modelo, seja qual for o escolhido no chat.
- **Tarefas em segundo plano dos aplicativos**: pequenos trabalhos de um aplicativo que não indica um modelo próprio. As respostas dos chats não entram.

"Como antes, nenhum modelo aqui" não muda nada. Se o modelo falhar, a tarefa termina com uma mensagem; o texto nunca é enviado para a nuvem no lugar dele. Você também pode escolher o modelo pelo nome em qualquer lista de modelos.

A escolha pertence a este dispositivo. Uma sincronização ou um backup leva seus chats e cartões, nunca o modelo, suas configurações ou tarefas; um telefone com o mesmo espaço de trabalho não baixa nada.

## Memória e velocidade

- A primeira resposta é lenta, porque o modelo precisa ser carregado. Após dez minutos parado, ele sai da memória; "Liberar a memória" faz isso na hora.
- "Contexto" é quanto texto o modelo consegue receber. Um mais longo precisa de mais memória. Se um texto não couber, o erro avisa.
- "Roda em": "Somente processador" é o começo seguro. "Placa de vídeo, o quanto couber" pode ser mais rápido. A opção não aparece onde o programa não pode usar uma placa.
- O modelo responde a um pedido por vez; os outros esperam.

## Atualizar, voltar, excluir

Quando uma atualização do motor traz uma versão mais nova, "Atualizar" a baixa e só a usa depois que ela responde a uma pergunta de teste. Até lá, a antiga funciona. "Usar a outra versão" volta atrás. "Excluir" libera o espaço em disco; excluir o último modelo exclui também o programa.

Não funciona em um telefone nem em um Mac com processador Intel.

Veja também [[models]], [[settings]] e [[molfar]].
