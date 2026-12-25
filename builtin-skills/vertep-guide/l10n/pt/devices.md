<!-- source: afd7b7a26dbf -->
# Dispositivos, sincronização e backups

Como usar o Molfar Vertep no celular, levar suas histórias entre dispositivos, instalá-lo como um app e migrar para um computador novo. Não sabe qual dessas opções você precisa? Comece por [[moving]].

## Abrindo pelo celular

Em Configurações, Servidor, "Permitir outros dispositivos da minha rede" deixa um celular ou outro computador na mesma rede abrir o Molfar Vertep. Um código QR mostra o endereço; escaneie com a câmera do celular. Cada conta continua precisando da senha. Celulares só permitem o microfone e instalar como app via HTTPS, então para isso você liga "Usar HTTPS" na mesma seção. Essas seções ficam visíveis para o administrador.

## Instale como um app

"Instalar app" no menu da conta coloca o Molfar Vertep na sua tela inicial ou na lista de apps do computador. Ele então abre em sua própria janela, sem a barra do navegador, mas o navegador continua rodando por baixo. Em um computador também há um programa que não precisa de navegador: [[desktop-app]]. Em um iPhone, mostra onde o Safari guarda: Compartilhar e depois Adicionar à Tela de Início. Um celular que abre seu computador em um endereço http precisa de https primeiro, e a caixa de diálogo explica como. Um app aberto também tem "Tela cheia", que o abre em uma aba própria do navegador que você pode instalar.

## Sincronização

"Sincronizar dispositivos" no menu da conta, ou Configurações, Sincronização. Entre com o Google uma vez em cada dispositivo. Quando parar de jogar, pressione "Enviar"; no outro dispositivo, pressione "Receber" e continue. Depois da primeira vez, só o que mudou viaja. Qual modelo de embeddings um dispositivo usa (Configurações, Memória) não é sincronizado: cada dispositivo mantém a sua própria escolha.

- Você escolhe o que viaja: apps e seus dados, os chats e projetos do Molfar, imagens, som e vídeo, e chaves de API com configurações MCP. As chaves viajam apenas se você ligá-las, protegidas com uma frase-passe que você digita em cada dispositivo.
- Se a mesma coisa mudou nos dois dispositivos, você escolhe qual versão manter. A lista é ordenada por app (Roleplay, Social, Molfar e as próprias configurações do motor), e sob cada um em pastas fechadas: Chats, Presets, Livros de Lore, Mundo e assim por diante. "Minha" ou "Sincronizada" em uma pasta responde tudo nela; abra uma pasta para responder uma por uma. "Manter a minha" e "Pegar a sincronizada" no topo respondem tudo de uma vez. A versão que você não mantém fica salva por 30 dias.
- Um chat de Roleplay é uma escolha. Seu Mundo, Painel e memória vão com ele, e a linha sob o chat diz quais deles a escolha cobre. Assim você nunca acaba com as mensagens de um dispositivo e o Mundo do outro.
- O código de um app sempre fica inteiro. Se você atualizou um app para versões diferentes em dois dispositivos, a mais nova é mantida sem pergunta. Se o código foi editado à mão em um deles, há uma única pergunta em "Código da aplicação", e ela cita as duas versões. Para isso, atualize o Molfar Vertep em todos os dispositivos: se o outro enviou os dados com um motor mais antigo, a pergunta também aparece; escolha então a versão mais nova.
- Arquivos que o Roleplay e o Social escrevem para si mesmos (contadores, temporizadores, listas que eles constroem de novo) não são perguntados. A versão mais nova vence, e a lista diz quantos foram resolvidos assim.
- Há também uma opção "Pasta" para uma pasta sincronizada (Syncthing, Google Drive para computador) ou um pen drive.

## Backup

Configurações, Cópia de segurança exporta todo o seu perfil: apps com seus dados, a memória do Molfar e os chats. Pressione "Exportar perfil". Adicione uma senha para incluir suas chaves de API, cifradas; sem ela, o backup não tem chaves e você as digita de novo. A importação primeiro mostra o que há dentro. Quando você pressiona "Substituir o meu perfil", seu perfil atual é salvo antes de ser substituído.

Um arquivo de cópia de segurança guarda um perfil de até 512 MB. Para um perfil maior, e para mover de um lado para o outro com frequência, use Sincronização.

## Apenas um app

Os detalhes de um app na página inicial têm "Exportar app", que faz um arquivo de backup só desse app. "Importar app" traz esse arquivo de volta. Veja [[apps]].

Veja também [[settings]].
