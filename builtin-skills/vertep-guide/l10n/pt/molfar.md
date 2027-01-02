<!-- source: cd84ae9fc9b0 -->
# Molfar, seu agente

O Molfar é o agente de IA integrado ao Molfar Vertep. Tudo aqui são arquivos comuns, e ele edita esses arquivos para você. Leia esta página se quiser mudar algo nos seus apps e não quiser fazer isso à mão.

## Onde ele vive

Abra a linha "Molfar" na página inicial. Ele ganha sua própria aba, a página do agente. Escreva na caixa e pressione Enter para enviar (no celular, Enter faz uma nova linha e o botão de seta envia). Digite `/` para comandos e modelos, ou `@` para nomear um arquivo ou uma coisa de um app (um personagem, lorebook, preset, persona, grupo, mundo, agente, chat ou registro de Chronicle) para que ele olhe exatamente aquele. A lista mostra o que você digita depois de `@` como sua linha de busca; os chips abaixo dela mostram só um tipo, ou só arquivos.

"Stop" encerra uma execução na hora; a resposta passa então a dizer "Stopped", para que uma resposta interrompida nunca pareça terminada. Uma resposta que não deu certo diz "Failed" com o motivo; se nada foi feito ainda, "Try again" envia a mesma mensagem de novo. Avisos e erros aparecem no canto superior direito: um aviso some sozinho, um erro fica até você fechá-lo, e "Show all" abre um longo por inteiro.

Com um app aberto, "Dividir" coloca o Molfar à esquerda e o app ao vivo à direita, para você vê-lo mudar enquanto pergunta. No celular, ele é apenas mais uma aba.

## O que ele pode fazer

O Molfar consegue trabalhar com muitos arquivos de uma vez, como todos os cartões de personagem ou todas as entradas de um lorebook. Pergunte coisas como "Quantos cartões não têm tags?", "Quais entradas estão desativadas?" ou "Qual é a diferença entre estes dois livros?". Ele calcula a resposta no seu computador e envia ao modelo só a contagem e uma pequena amostra, o que deixa essas perguntas baratas. Se não conseguiu ler um arquivo, ele avisa, porque a contagem então o deixa de fora.

Ele também pode mudar o mesmo campo em vários arquivos num só passo. Cada arquivo é verificado antes: se uma verificação falhar, nada é gravado. Se um arquivo mudar enquanto ele trabalha, ele informa quais arquivos foram alterados e quais ficaram como estavam.

- Mudar um app: telas, comportamento, cores, layout.
- Criar um novo app a partir de um modelo inicial e depois desenvolvê-lo com você.
- Editar dados dentro dos apps, por exemplo cartões de personagem e lorebooks, mesmo os muito grandes.
- Adicionar plugins e mudar temas.
- Gerar imagens com os modelos de imagem que você configurou.
- Olhar uma imagem: um print que você anexou ou um arquivo de imagem no workspace. Se o modelo dele não consegue ver, o "Modelo de visão" de "Conexões e modelos" olha e conta para ele.
- Manter notas e propor entradas de memória e habilidades.
- Se você for o administrador, ajudar com contas e configurações do servidor. Cada mudança assim espera sua aprovação.

Ele olha antes de mudar, trabalha em pequenos passos, confere o próprio trabalho e termina com um relatório curto do que mudou e de como desfazer. Enquanto ele trabalha, a linha acima da resposta diz em palavras simples em que passo ele está ("Reading a file", "Changing settings"), conta os passos quando termina e nomeia um passo que falhou. Abaixo dela, a lista de passos fica aberta: leituras e buscas se juntam numa linha "Looked around", o raciocínio dele numa linha "Reasoning", e cada mudança é um passo próprio com seu diff. "Steps / Master view" no topo da lista passa para o registro bruto (o nome próprio de cada ferramenta, seus argumentos e quanto tempo levou), com um link para o prompt no inspetor. Sua última escolha vale para todos os chats.

## O nome dele, o retrato dele e as suas cores

Em Configurações > Molfar, o bloco "Name and portrait" permite chamá-lo de outra coisa e dar a ele uma imagem sua. O nome aparece em todo o app, nas notificações e no guia, e ele atende por ele. "Use the default name" e "Use the default picture" trazem o Molfar de volta. A imagem é recortada em um quadrado. Só você pode mudá-los: ele não pode. Nas instruções permanentes dele, você pode escrever `{{agent}}` onde ele deve dizer o próprio nome.

Para mudar as cores da interface, abra o menu no canto superior direito e pressione "New theme from this one" em Theme. Ele salva as cores que você vê agora como um arquivo, `themes/<name>.json`, e passa a usá-lo. Depois peça ao Assistant para mudá-las: digite @, escolha esse arquivo e diga o que você quer, por exemplo "make the accent closer to maroon and the dark colours a little more blue". Você vê a mudança antes de pressionar Apply. Se o Assistant for usar um nome de cor que não existe, ou deixar o texto difícil de ler, ele se corrige primeiro. O modo Agent também pode criar um tema do zero, com a habilidade "shell-theme".

## O que ele pergunta primeiro

- **Pedidos grandes ou pouco claros.** Para um app novo ou um recurso grande, ele faz algumas perguntas com opções primeiro.
- **Arquivos protegidos.** Por padrão, os arquivos de código de um app e a página principal dele são protegidos, assim como as instruções permanentes do próprio Molfar e o arquivo de parâmetros do modelo. Um cartão pergunta "Allow" ou "Don't allow", e a resposta vale só para aquele pedido. Você edita a lista em Configurações, Molfar.
- **Custo.** Antes de uma tarefa grande, de uma geração de teste paga ou de uma imagem paga, ele mostra uma estimativa e espera seu sim. Depois que você manda seguir com uma tarefa grande, uma barra fina acima da caixa de mensagem mostra quanto a execução já gastou em relação à estimativa ("80% of the estimate · $0.40 of $0.50"), com "Review" (todos os passos por inteiro) e "Stop". A partir de 80% ela fica âmbar e diz "Close to the estimate" e, depois da estimativa, "Over the estimate". Ela só mede: nada para sozinho quando a estimativa acaba. Mude isso em Configurações, Molfar, "Verificações de custo".
- **Comandos do shell.** Dependem do modo, veja abaixo.
- **Mudanças nos dados de um app.** Um app pode pedir que o Molfar pergunte antes de mudar os dados dele; o Roleplay faz isso ao aplicar ou desfazer mudanças em um cartão de personagem. Um cartão mostra a pergunta do app, o que mudaria e os dois botões do app ("Apply" e "Skip", se o app não indicar outros), em qualquer modo, inclusive "Works on its own". Só com um sim a mudança é enviada; com um não nada é gravado e ele segue sem ela.

Um sim ou não sobre um passo que ele está prestes a dar (um arquivo protegido, um comando do shell, uma entrada de memória, um custo) aparece dentro desse passo na resposta dele, marcado "Waiting for you", com o comando ou o diff, as opções e "Skip and explain" para dizer não com um motivo que ele lê. A lista de passos se abre sozinha, e uma linha acima da caixa de mensagem diz que ele está esperando, com "Show" para rolar de volta até o passo. Uma pergunta que ele faz a você (com opções ou para responder com suas palavras) fica acima da caixa de mensagem.
- **Uma tarefa muito longa.** A cada 150 chamadas de ferramenta, ele pergunta se deve continuar; "Stop" faz com que ele informe o que está feito e o que falta. Com as verificações de custo desativadas, ele não pergunta.

Ele também para por conta própria quando fica dando voltas: a mesma chamada com a mesma resposta é recusada a partir da quinta vez, e após muitas recusas a execução termina com uma linha dizendo isso. O que ele alterou permanece.

## Como uma mensagem é executada

A linha acima da caixa de mensagem reúne tudo o que decide como sua próxima mensagem será executada: quanto o Molfar faz, o modelo e o raciocínio dele, e as permissões. Enquanto ele trabalha, uma mudança ali vale para a próxima mensagem. Como Agent, ele também lê uma mensagem que você envie nesse meio-tempo, depois do passo atual. Uma resposta rápida e o Assistant não leem nenhuma: suas palavras esperam na caixa até a resposta terminar.

- **Quick answer** (2 chamadas ao modelo) é o balcão de consulta do guia: pergunte como algo funciona no Molfar Vertep ou num app instalado. A primeira chamada escolhe as páginas do guia que respondem à pergunta, a segunda responde a partir delas, com os passos. Sem ferramentas, sem arquivos, sem mensagens anteriores, por isso é barato e rápido. Quando o guia não cobre a pergunta, a resposta diz isso e nomeia as páginas mais próximas. Se você pedir para fazer ou verificar algo no seu espaço de trabalho, a resposta diz que isso é trabalho do Agent e oferece "Ask again as Agent". Uma resposta rápida é marcada "Quick answer".
- **Assistant** trabalha em até 3 arquivos que você escolhe com @: um cartão, um lorebook, um preset, um agente, um mundo, um chat, um registro de Chronicle ou qualquer arquivo de texto. Ele lê só esses arquivos e suas palavras. Ou responde sobre eles (por exemplo, resume um chat ou avalia um cartão) ou muda um deles, mostrado como diff com "Apply" e "Don't apply"; nada é gravado antes de você pressionar Apply. Uma imagem guardada dentro de um arquivo, como o retrato de um cartão, não conta para o tamanho máximo do arquivo e fica como está. Chats só são lidos, nunca alterados. Num chat que só planeja, ele mostra a mudança e não grava nada. Se o arquivo mudou enquanto o cartão estava aberto, nada é gravado e a resposta diz isso. Um pedido grande demais para ele termina com "Ask again as Agent". A resposta é marcada "Assistant", junto com o modo como terminou.
  Ao lado de Assistant no menu (abaixo dele no celular) você escolhe o máximo de chamadas que uma mensagem pode fazer: 1-2 (o padrão), 2-3, 3-5 ou 5-7. Um orçamento maior deixa uma mudança longa ir em passos, ainda com um Apply no final. Se as chamadas acabarem antes, você recebe a parte feita até então para aplicar, e a resposta diz para escolher mais chamadas ou pedir de novo o restante.
- **Agent** (muitas chamadas) trabalha no seu espaço de trabalho: lê, muda e verifica arquivos, apps e configurações.

A última escolha fica valendo para todos os chats até você mudá-la.

Num projeto, um chat novo começa com o modelo e o raciocínio que você escolheu por último naquele projeto.

Ao lado do modelo, uma pequena marca diz onde ele roda: "On this machine" (um modelo no seu próprio computador ou na rede de casa) ou "Cloud" (no provedor, pela internet). Se a lista de modelos não diz onde um modelo roda, a marca diz "Not known". No celular, a mesma linha fica na parte de baixo da folha de modelos.

Abaixo de cada resposta, uma linha diz o que ela gastou, por exemplo "2 model calls · 6 tool calls · 12.0k tok". Toque nela para ver os detalhes. As contagens de tokens são as do próprio provedor; como a entrada se divide entre prompt, ferramentas, tarefas anteriores e resultados de ferramentas é uma estimativa do Molfar. Se o provedor não informou contagens, a linha diz "usage not reported" em vez de 0. O inspetor de prompt marca as respostas rápidas e os pedidos do Assistant e os lista com o chat a que pertencem.

## Modo

O seletor de permissões nessa linha (o escudo) decide o que ele pode fazer sem perguntar. Cada chat guarda sua própria escolha; um chat novo começa com a sua última.

- **Works on its own** planeja as mudanças grandes primeiro, depois edita e roda comandos.
- **Asks before commands** pula a etapa do plano e mostra cada comando do shell para o seu sim.
- **Only plans** apenas lê e planeja, e não muda nada. Depois de um plano, "Apply proposal" passa para "Works on its own" e o executa.

## Como desfazer

Abaixo de uma resposta que mudou algo, você vê uma linha, como "Changed 3 files · memory +1 · 2 questions", com "What changed" (a lista de arquivos, entradas de memória e habilidades) e "Undo". "Undo" pergunta primeiro e depois devolve o código de cada app ao que era antes daquela execução e esquece as entradas de memória que a execução salvou. Seus chats e uploads ficam. Uma habilidade que a execução salvou, uma entrada que substituiu uma mais antiga, ou uma entrada que ele removeu ("memory −1") não é desfeita ali; mude-as em "Memory and skills". As configurações de projeto de um app também têm "Checkpoints": pontos salvos do código do app, que o Molfar cria antes de mudar o app. Você pode adicionar os seus com "Save checkpoint", e "Restore" pergunta primeiro. Cada restauração também é salva, então pode ser desfeita.

## Memória e habilidades

"Memory and skills" fica no menu ⋯ no topo do chat. Abre como cartões: "About you" e geral, um cartão por projeto que tem memória, "Skills", "My commands" (seus próprios prompts da pasta de comandos), "Templates" e o inspetor de prompt; um cartão abre seu editor, e "Back" volta aos cartões. A caixa de busca acima dos cartões pesquisa toda a memória. A memória guarda o que ele mantém entre os chats; ele propõe entradas e salva uma apenas quando você concorda. Peça para ele esquecer algo e ele mostra a entrada com "Remove", "Later" e "Keep"; só "Remove" apaga. As habilidades são instruções curtas para um tipo de trabalho; "New skill" escreve uma e "Improve with Molfar" a refina. Veja [[projects-and-chats]] para as específicas de cada projeto.

### A caixa de entrada

O sino no topo da página guarda o que espera por você, com um número quando há algo. Um cartão que propõe uma entrada de memória ou uma habilidade tem três respostas: "Save", "Later" e "Skip". "Later" deixa a proposta na caixa de entrada, e o mesmo vale para um cartão que ninguém respondeu e para uma sugestão que o Molfar faz depois de uma tarefa longa.

- Uma entrada de memória pode ser editada antes de salvar. Uma habilidade é mostrada inteira, ou como diff quando altera uma habilidade que você já tem, e é salva como é mostrada. Para mudá-la, pule-a e diga ao Molfar o que corrigir.
- "Skip" é lembrado, então o Molfar não traz a mesma proposta de volta. "Skip all" esvazia a lista.
- Um chat que terminou enquanto você estava em outro chat também espera na caixa de entrada, com "Open" e "Dismiss". A lista de chats o marca da mesma forma.

## Bom saber

- Modelos pequenos ou gratuitos: o "Modo de modelo pequeno" em Configurações, Molfar envia um prompt mais curto.
- O inspetor de prompt (menu ⋯ no topo) mostra o que o modelo realmente recebeu. O total com "≈" é a estimativa do próprio motor, contada para cima; "in / out" é o que o provedor contou. A prévia do prompt do Roleplay conta com outro método, então mostra um número menor para o mesmo prompt.
- Chats longos podem ser resumidos com "Compact conversation" ou `/compact`.
- As palavras usadas aqui são explicadas no [[glossary]].
