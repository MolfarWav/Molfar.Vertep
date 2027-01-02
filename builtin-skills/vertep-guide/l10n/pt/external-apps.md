<!-- source: f3dcb085e166 -->
# Acesso para apps externos

Outro app de IA no seu computador, como o Claude Desktop ou o Claude Code, pode ler seus cartões de personagem do Molfar Vertep. Use quando quiser discutir ou conferir um cartão lá sem copiar textos à mão. Fica desligado até você ligar. O app lê e, se você permitir, pode pedir uma alteração; por conta própria não altera nada.

## Ligar

1. Abra as Configurações e escolha **Servidores MCP**. Só o administrador vê o bloco **Acesso para apps externos**.
2. Marque **Permitir que apps externos leiam**.
3. Pressione **Adicionar app**, dê um nome, escolha quanto tempo o acesso dura (1, 7, 30 ou 90 dias) e se ele também pode ler lorebooks. Depois pressione **Adicionar app** de novo.
4. Em **Configuração**, copie o texto para o seu app. No Claude Desktop, adicione-o ao arquivo de configuração e reinicie o Claude Desktop. No Claude Code, rode o comando num terminal.

O Molfar Vertep precisa estar rodando enquanto o outro app lê. Os dois rodam no mesmo computador; um celular ou outro computador não pode usar isso.

## O que o app pode ler

- A lista dos seus cartões: nomes e tags.
- Os campos de um cartão, alguns de cada vez.
- Entradas dos lorebooks, se você permitiu.

Nunca recebe chats, o livro de mundo próprio de um chat, memória, hábitos, chaves de API ou seus arquivos.

## Deixar o app pedir uma alteração

Abaixo do nome do app há uma opção separada, **Pode pedir alterações nos cartões**. Ela fica desligada para todos os apps até você marcar. O app pode então pedir para alterar um campo de texto de um cartão por vez, por exemplo o cenário. Nome, tags, saudações, lorebooks, hábitos, a Alma e imagens ficam fora do alcance.

1. Quando um app pede, o botão **Alterações para revisar** aparece na barra de cima. A mesma lista abre em Configurações, **Servidores MCP**.
2. Leia a alteração: palavras retiradas ficam riscadas, palavras novas ficam sublinhadas. Caracteres que não aparecem são mostrados como códigos, por exemplo U+200B. Leia mesmo que você tenha pedido: um app pode ser enganado por um texto que leu.
3. Toque em **Aplicar esta alteração**, **Recusar** ou **Recusar e impedir este app de pedir**.

- Um pedido espera 30 minutos e um app pode ter 3 esperando. Fechar o Molfar Vertep os descarta.
- Se o cartão mudou depois do pedido, nada é gravado e o app precisa pedir de novo.
- **Desfazer** traz o texto antigo de volta por quase uma hora depois de aplicar.

## Parar

- **Remover acesso** ao lado do nome do app o para na hora. Para dar acesso de novo, adicione o app outra vez.
- Desmarcar **Permitir que apps externos leiam** pausa todos os apps e mantém a lista.
- O acesso também termina na data dele.

A linha mostra quando o app leu algo pela última vez.

## Custo

O Molfar Vertep não cobra nada por isso e não chama nenhum modelo. Mas o que o outro app lê vai para o provedor de modelo dele, que pode cobrar de você ou descontar do seu plano.

> A direção oposta, ferramentas que o próprio Molfar Vertep chama, é a lista acima deste bloco. Veja [[settings]].
