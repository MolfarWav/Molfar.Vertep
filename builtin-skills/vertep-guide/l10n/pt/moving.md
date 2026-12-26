<!-- source: 6827b22e7288 -->
# Leve seus chats e jogue no celular

Qual caminho escolher quando você quer seus chats em um celular, em outro computador ou em outra cópia do Molfar Vertep. As mesmas perguntas estão no menu da conta, "Celular e outros dispositivos".

## Qual caminho eu preciso?

- **Jogar em um celular, com o computador ligado:** Abra o Molfar Vertep do computador no celular. Nada é movido.
- **Jogar em um celular Android sem o computador:** Instale o app Android e use a Sincronização.
- **Mudar para outro computador:** Use a Sincronização.
- **Sair do `Molfar-Vertep.bat` para o app de desktop:** O app de desktop move seus chats para dentro de si.
- **Guardar uma cópia para o caso de algo quebrar:** Exporte um arquivo de cópia de segurança.

## Em um celular, com o computador ligado

1. No computador, abra Configurações, "Servidor" e ligue "Permitir outros dispositivos da minha rede". Um código QR aparece.
2. Aponte a câmera do celular para o código. Os dois precisam estar no mesmo Wi-Fi.
3. Entre com o mesmo nome e senha.

São os mesmos chats, então o que você escreve no celular aparece na hora no computador. Isso também funciona em um iPhone. Quando o computador dorme ou o Molfar Vertep é encerrado, o celular não consegue alcançá-lo.

## Em um celular Android, sem o computador

1. No celular, instale o app Android: o arquivo `.apk` na página de lançamentos no GitHub. Crie uma conta nele.
2. No computador, abra "Sincronizar dispositivos" no menu da conta, entre com o Google e pressione "Enviar".
3. No celular, abra "Sincronizar dispositivos", entre com a mesma conta Google e pressione "Receber".

A partir daí, pressione "Enviar" onde você para e "Receber" onde você continua. Não há app para iPhone.

## Para outro computador, ou outra cópia neste

1. Na cópia antiga, abra "Sincronizar dispositivos" e entre com o Google. Sem Google, escolha uma pasta que as duas cópias consigam abrir: um pendrive USB ou uma pasta compartilhada.
2. Para levar também suas chaves de API, ligue-as em "O que viaja" e defina uma frase-senha. Caso contrário, você digita as chaves de novo.
3. Pressione "Enviar" e espere até terminar.
4. Na cópia nova, crie uma conta e abra "Já tenho chats em outro lugar" na tela de boas-vindas. Conecte a mesma conta ou pasta do Google e pressione "Receber".

Faça o passo 4 antes de instalar apps na cópia nova: assim ela não pergunta nada. Se ela perguntar qual versão manter, escolha "Usar a sincronizada". A cópia antiga mantém tudo. Depois da mudança, cada cópia tem seus próprios chats novos até você sincronizar de novo.

## Do Molfar-Vertep.bat para o app de desktop

No primeiro início, o app de desktop encontra a cópia que você inicia com `Molfar-Vertep.bat` e oferece mover seus chats. Pare essa cópia primeiro e depois escolha “Move my chats”. Sua conta, chats, personagens, apps, configurações e chaves mudam para dentro do app. Eles vão para a pasta que você escolheu quando instalou o app. Com muitos chats isso pode levar vários minutos, principalmente se a pasta estiver em outro disco. A janela mostra quanto já foi feito.

O app verifica cada arquivo e abre os chats no novo lugar. Só então ele esvazia o antigo. Se ele estiver em outro disco, a cópia antiga vai para a Lixeira como uma pasta chamada “Molfar Vertep old chats”. Esvazie a Lixeira quando vir que tudo está lá. Se algo der errado no caminho, seus chats ficam onde estavam.

Depois da mudança, o `Molfar-Vertep.bat` abre esses mesmos chats. Uma versão mais antiga dele mostra um Molfar Vertep vazio até se atualizar.

Se você escolheu “Start empty”, ou sua cópia está em outro lugar, clique com o botão direito no ícone ao lado do relógio e escolha “Move chats here from another copy…”. Chats que o app já tem não se misturam com os novos: eles são postos de lado, em uma pasta separada, e o app mostra onde. O mesmo item do menu os traz de volta.

## Um arquivo de cópia de segurança

Configurações, "Cópia de segurança", "Exportar perfil" cria um único arquivo. Ele guarda um perfil de até 512 MB. Um maior, geralmente por causa de muitas fotos, não cabe: use a Sincronização.

Veja também [[devices]], [[desktop-app]].
