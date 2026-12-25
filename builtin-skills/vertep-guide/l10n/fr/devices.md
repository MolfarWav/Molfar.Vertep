<!-- source: afd7b7a26dbf -->
# Appareils, synchronisation et sauvegardes

Comment utiliser Molfar Vertep sur un téléphone, transporter vos histoires entre appareils, l'installer comme une application et passer à un nouvel ordinateur. Vous ne savez pas lesquels vous besoin ? Commencez par [[moving]].

## L’ouvrir depuis un téléphone

Dans Paramètres, Serveur, « Autoriser les autres appareils de mon réseau » permet à un téléphone ou un autre ordinateur du même réseau d’ouvrir Molfar Vertep. Un code QR affiche l’adresse ; scannez-le avec l’appareil photo du téléphone. Chaque compte garde son mot de passe. Les téléphones n’autorisent le micro et l’installation en app qu’en HTTPS, donc pour cela activez « Utiliser HTTPS » dans la même section. Ces sections sont visibles par l’administrateur.

## L’installer comme une app

« Installer l’app » dans le menu du compte place Molfar Vertep sur votre écran d’accueil ou dans la liste d’apps de votre ordinateur. Il s’ouvre alors dans sa propre fenêtre, sans la barre du navigateur, mais le navigateur tourne toujours en dessous. Sur un ordinateur, il existe aussi un programme qui n’a pas besoin de navigateur : [[desktop-app]]. Sur un iPhone, il indique où Safari le garde : Partager, puis Sur l’écran d’accueil. Un téléphone qui ouvre votre ordinateur à une adresse http a d’abord besoin de https, et la boîte de dialogue explique comment. Une app ouverte propose aussi « Plein écran », qui l’ouvre dans son propre onglet de navigateur que vous pouvez installer.

## Synchro

« Synchroniser les appareils » dans le menu du compte, ou Paramètres, Synchro. Connectez-vous avec Google une fois sur chaque appareil. Quand vous arrêtez de jouer, appuyez sur « Envoyer » ; sur l’autre appareil appuyez sur « Récupérer » et continuez. Après la première fois, seuls les changements circulent. Le modèle d’embeddings qu’un appareil utilise (Paramètres, Mémoire) n’est pas synchronisé : chaque appareil garde son propre choix.

- Vous choisissez ce qui circule : les apps et leurs données, les chats et projets de Molfar, les images, le son et la vidéo, ainsi que les clés API et les paramètres MCP. Les clés ne circulent que si vous les activez, verrouillées par une phrase secrète que vous saisissez sur chaque appareil.
- Si la même chose a changé sur les deux appareils, vous choisissez la version à garder. La liste est triée par app (Roleplay, Social, Molfar et les propres paramètres du moteur), et sous chacune en dossiers fermés : Chats, Presets, Lorebooks, World et ainsi de suite. « La mienne » ou « Synchronisée » sur un dossier répond pour tout ce qu’il contient ; ouvrez un dossier pour répondre une par une. « Garder la mienne » et « Prendre la synchronisée » en haut répondent à tout d’un coup. La version que vous ne gardez pas est conservée pendant 30 jours.
- Un chat Roleplay est un seul choix. Son World, son Dashboard et sa mémoire l’accompagnent, et la ligne sous le chat indique lesquels le choix couvre. Ainsi vous ne vous retrouvez jamais avec les messages d’un appareil et le World de l’autre.
- Le code d’une app reste toujours entier. Si vous avez mis une app à jour vers des versions différentes sur deux appareils, la plus récente est gardée sans question. Si son code a été modifié à la main sur l’un d’eux, il y a une seule question sous « Code de l'application », et elle nomme les deux versions. Pour cela, mettez Molfar Vertep à jour sur chaque appareil : si l’autre appareil a envoyé ses données avec un moteur plus ancien, la question apparaît aussi ; prenez alors la version la plus récente.
- Les fichiers que Roleplay et Social écrivent pour eux-mêmes (compteurs, minuteurs, listes qu’ils reconstruisent) ne sont pas demandés. La version la plus récente l’emporte, et la liste indique combien ont été réglés ainsi.
- Il existe aussi une option « Dossier » pour un dossier synchronisé (Syncthing, Google Drive pour ordinateur) ou une clé USB.

## Sauvegarde

Paramètres, Sauvegarde exporte tout votre profil : les apps avec leurs données, la mémoire et les chats de Molfar. Appuyez sur « Exporter le profil ». Ajoutez un mot de passe pour inclure vos clés API, chiffrées ; sans mot de passe, la sauvegarde ne contient aucune clé et vous les saisissez de nouveau. L’import affiche d’abord son contenu. Quand vous appuyez sur « Remplacer mon profil », votre profil actuel est enregistré avant d’être remplacé.

Un seul fichier de sauvegarde contient un profil pouvant atteindre 512 Mo. Pour un profil plus volumineux, et pour des allers-retours fréquents, utilisez « Synchro ».

## Une seule app

Les détails d’une app sur la page d’accueil proposent « Exporter l’app », qui crée un fichier de sauvegarde de cette seule app. « Importer l’app » importe un tel fichier. Voir [[apps]].

Voir aussi [[settings]].
