<!-- source: cd84ae9fc9b0 -->
# Molfar, votre agent

Molfar est l’agent IA intégré à Molfar Vertep. Tout ici est fait de simples fichiers, et il modifie ces fichiers pour vous. Lisez cette page si vous voulez changer quelque chose dans vos apps sans le faire à la main.

## Où il vit

Ouvrez la ligne « Molfar » de la page d’accueil. Il a son propre onglet, la page de l’agent. Écrivez dans la zone et appuyez sur Entrée pour envoyer (sur un téléphone, Entrée crée une nouvelle ligne et le bouton fléché envoie). Tapez `/` pour les commandes et modèles, ou `@` pour nommer un fichier ou une chose d’une app (un personnage, un livre de lore, un préréglage, un persona, un groupe, un monde, un agent, un chat ou un enregistrement de Chronicle) afin qu’il examine exactement celui-là. La liste affiche ce que vous tapez après `@` comme ligne de recherche ; les puces en dessous n’en montrent qu’un seul type, ou seulement des fichiers.

Stop arrête une exécution immédiatement ; la réponse indique alors « Stopped », pour qu’une réponse interrompue n’ait jamais l’air terminée. Une réponse qui n’a pas pu être faite indique « Failed » avec la raison ; si rien n’a encore été fait, « Try again » renvoie le même message. Les notes et les erreurs apparaissent en haut à droite : une note disparaît d’elle-même, une erreur reste jusqu’à ce que vous la fermiez, et « Show all » en ouvre une longue en entier.

Avec une app ouverte, « Scinder » place Molfar à gauche et l’app en direct à droite, pour que vous la regardiez changer pendant que vous demandez. Sur un téléphone, il est simplement un autre onglet.

## Ce qu’il peut faire

Molfar peut parcourir de nombreux fichiers à la fois, comme toutes les cartes de personnage ou toutes les entrées d’un livre de lore. Posez des questions comme « Combien de cartes n’ont pas de tags ? », « Quelles entrées sont désactivées ? » ou « Qu’est-ce qui diffère entre ces deux livres ? ». Il calcule la réponse sur votre ordinateur et n’envoie au modèle que le total et un court échantillon, ce qui rend ces questions peu coûteuses. Si un fichier n’a pas pu être lu, il le dit, car le total le laisse alors de côté.

Il peut aussi modifier le même champ dans plusieurs fichiers en une seule étape. Chaque fichier est d’abord vérifié : si une vérification échoue, rien n’est écrit. Si un fichier change pendant qu’il travaille, il indique quels fichiers ont été modifiés et lesquels ont été laissés tels quels.

- Modifier une app : ses écrans, son comportement, ses couleurs, sa disposition.
- Créer une nouvelle app à partir d’une base, puis la développer avec vous.
- Modifier des données dans les apps, par exemple les cartes de personnage et les livres de lore, même très grands.
- Ajouter des plugins et changer des thèmes.
- Générer des images avec les modèles d’image que vous avez configurés.
- Regarder une image : une capture d’écran que vous avez jointe ou un fichier image dans l’espace de travail. Si son propre modèle ne voit pas, le « Modèle de vision » de « Connexions et modèles » regarde et le lui dit.
- Garder des notes, et proposer des entrées de mémoire et des compétences.
- Si vous êtes administrateur, aider avec les comptes et les réglages du serveur. Chaque changement de ce type attend votre approbation.

Il regarde avant de modifier, travaille par petites étapes, vérifie son travail et termine par un court rapport sur ce qui a changé et comment l’annuler. Pendant qu’il travaille, la ligne au-dessus de sa réponse nomme en mots simples l’étape en cours (« Reading a file », « Changing settings »), compte les étapes quand il a fini et nomme une étape qui a échoué. En dessous, la liste des étapes reste ouverte : les lectures et recherches se regroupent en une ligne « Looked around », son raisonnement en une ligne « Reasoning », et chaque modification est une étape à part avec son diff. « Steps / Master view » en haut de la liste bascule vers le journal brut (le nom propre de chaque outil, ses arguments et sa durée) avec un lien vers le prompt dans l’Inspector. Votre dernier choix vaut pour tous les chats.

## Son nom, son image et vos couleurs

Dans Paramètres > Molfar, le bloc « Name and portrait » vous permet de l’appeler autrement et de lui donner votre propre image. Le nom s’affiche dans toute l’app, dans les notifications et dans le guide, et il y répond. « Use the default name » et « Use the default picture » ramènent Molfar. L’image est recadrée en carré. Vous seul pouvez les modifier : lui ne peut pas. Dans ses instructions permanentes, vous pouvez écrire `{{agent}}` là où il doit dire son propre nom.

Pour changer les couleurs de l’interface, ouvrez le menu en haut à droite et appuyez sur « New theme from this one » sous Theme. Cela enregistre les couleurs que vous voyez maintenant dans un fichier, `themes/<name>.json`, et bascule dessus. Demandez ensuite à Assistant de les changer : tapez @, choisissez ce fichier et dites ce que vous voulez, par exemple « make the accent closer to maroon and the dark colours a little more blue ». Vous voyez le changement avant d’appuyer sur Apply. Si Assistant devait utiliser un nom de couleur qui n’existe pas, ou rendre le texte difficile à lire, il se corrige d’abord. Le mode Agent peut aussi créer un thème à partir de rien, avec la compétence « shell-theme ».

## Ce qu’il demande d’abord

- **Demandes importantes ou peu claires.** Pour une nouvelle app ou une grosse fonctionnalité, il pose d’abord quelques questions avec des options.
- **Fichiers protégés.** Par défaut, les fichiers source d’une app et sa page principale sont protégés, ainsi que ses propres instructions permanentes et le fichier des paramètres du modèle. Une carte demande « Allow » ou « Don't allow », et la réponse ne vaut que pour cette seule demande. Vous modifiez la liste dans Paramètres, Molfar.
- **Coût.** Avant une grosse tâche, une génération de test payante ou une image payante, il montre une estimation et attend votre accord. Une fois que vous avez donné le feu vert à une grosse tâche, une fine barre au-dessus de la zone de message compare ce que l’exécution a dépensé à cette estimation (« 80% of the estimate · $0.40 of $0.50 »), avec Review (chaque étape en entier) et Stop. À partir de 80 %, elle devient ambre et indique « Close to the estimate », puis « Over the estimate » au-delà. Elle ne fait que mesurer : rien ne s’arrête de lui-même quand l’estimation est épuisée. Modifiez ceci dans Paramètres, Molfar, Contrôles de coût.
- **Commandes shell.** Selon le mode, ci-dessous.
- **Modifications des données d’une app.** Une app peut demander que Molfar pose la question avant de modifier ses données par son intermédiaire ; Roleplay le fait pour appliquer ou annuler des modifications d’une fiche de personnage. Une carte affiche la question de l’app, ce qui changerait et les deux boutons de l’app (« Apply » et « Skip », sauf si l’app en nomme d’autres), dans tous les modes, Works on its own compris. Seul un oui envoie la modification ; sur un non, rien n’est écrit et il continue sans elle.

Un oui ou un non sur une étape qu’il s’apprête à faire (un fichier protégé, une commande shell, une entrée de mémoire, un coût) s’affiche dans cette étape de sa réponse, marqué « Waiting for you », avec la commande ou le diff, les choix, et « Skip and explain » pour dire non avec une raison qu’il lit. La liste des étapes s’ouvre d’elle-même, et une ligne au-dessus de la zone de message indique qu’il attend, avec « Show » pour revenir à l’étape. Une question qu’il vous pose (avec des options ou avec vos propres mots) reste au-dessus de la zone de message.
- **Une tâche très longue.** Tous les 150 appels d’outils, il demande s’il doit continuer ; « Stop » l’amène à indiquer ce qui est fait et ce qui reste. Quand les contrôles de coût sont désactivés, il ne demande pas.

Il s’arrête aussi de lui-même quand il tourne en rond : le même appel avec la même réponse est refusé à partir de la cinquième fois, et après de nombreux refus l’exécution se termine par une ligne qui le signale. Ce qu’il a modifié reste.

## Comment un message s’exécute

La rangée au-dessus de la zone de message contient tout ce qui décide comment votre prochain message s’exécute : ce que Molfar fait et dans quelle mesure, le modèle et son raisonnement, et les autorisations. Pendant qu’il travaille, un changement à cet endroit s’applique au message suivant. En mode Agent, il lit aussi un message envoyé entre-temps, après son étape en cours. Une réponse rapide et Assistant n’en lisent aucun : vos mots attendent dans la zone jusqu’à la fin de la réponse.

- **Quick answer** (2 appels au modèle) est le guichet de renseignements du guide : demandez comment fonctionne quelque chose dans Molfar Vertep ou dans une app installée. Le premier appel choisit les pages du guide qui répondent à la question, le second répond à partir d’elles, avec les étapes. Pas d’outils, pas de fichiers, pas de messages précédents, c’est donc peu coûteux et rapide. Quand le guide ne couvre pas la question, la réponse le dit et nomme les pages les plus proches. Si vous lui demandez de faire ou de vérifier quelque chose dans votre espace de travail, la réponse indique que c’est le travail d’Agent et propose « Ask again as Agent ». Une réponse rapide est marquée « Quick answer ».
- **Assistant** travaille sur jusqu’à 3 fichiers que vous choisissez avec @ : une carte, un livre de lore, un préréglage, un agent, un monde, un chat, un enregistrement de Chronicle ou n’importe quel fichier texte. Il ne lit que ces fichiers et vos mots. Soit il répond à leur sujet (par exemple résume un chat ou juge une carte), soit il modifie l’un d’eux, affiché sous forme de diff avec « Apply » et « Don't apply » ; rien n’est écrit avant que vous appuyiez sur Apply. Une image stockée dans un fichier, comme le portrait d’une carte, ne compte pas dans la taille maximale du fichier et reste telle quelle. Les chats sont seulement lus, jamais modifiés. Dans un chat qui ne fait que planifier, il montre la modification et n’écrit rien. Si le fichier a changé pendant que la carte était ouverte, rien n’est écrit et la réponse le dit. Une demande trop grande pour lui se termine par « Ask again as Agent ». La réponse est marquée « Assistant », avec la façon dont elle s’est terminée.
  À côté d’Assistant dans le menu (en dessous sur un téléphone), vous choisissez le nombre maximal d’appels qu’un message peut faire : 1-2 (par défaut), 2-3, 3-5 ou 5-7. Un budget plus grand permet à une longue modification de se faire par étapes, toujours avec un seul Apply à la fin. Si les appels s’épuisent avant, vous obtenez la partie déjà faite à appliquer, et la réponse indique de choisir plus d’appels ou de redemander pour le reste.
- **Agent** (de nombreux appels) travaille dans votre espace de travail : il lit, modifie et vérifie des fichiers, des apps et des réglages.

Le dernier choix reste valable pour tous les chats jusqu’à ce que vous le changiez.

Dans un projet, un nouveau chat commence avec le modèle et le raisonnement que vous avez choisis en dernier dans ce projet.

À côté du modèle, une petite marque indique où il s’exécute : « On this machine » (un modèle sur votre propre ordinateur ou votre réseau domestique) ou « Cloud » (chez le fournisseur, via internet). Si la liste des modèles ne dit pas où un modèle s’exécute, elle indique « Not known ». Sur un téléphone, la même ligne se trouve en bas de la fiche du modèle.

Sous chaque réponse, une ligne indique ce qu’elle a demandé, par exemple « 2 model calls · 6 tool calls · 12.0k tok ». Touchez-la pour les détails. Les nombres de tokens sont ceux du fournisseur ; la répartition de l’entrée entre prompt, outils, tâches précédentes et résultats d’outils est une estimation de Molfar. Si le fournisseur n’a communiqué aucun nombre, la ligne indique « usage not reported » au lieu de 0. L’inspecteur de prompts marque les réponses rapides et les requêtes d’Assistant, et les liste avec le chat auquel elles appartiennent.

## Mode

Le sélecteur d’autorisations de cette rangée (le bouclier) décide de ce qu’il peut faire sans demander. Chaque chat garde son propre choix ; un nouveau chat commence avec votre dernier choix.

- **Works on its own** planifie d’abord les gros changements, puis modifie et exécute des commandes.
- **Asks before commands** saute l’étape de planification et vous montre chaque commande shell pour accord.
- **Only plans** ne fait que lire et planifier, et ne modifie rien. Après un plan, « Apply proposal » passe à Works on its own et le met en œuvre.

## Comment annuler

Sous une réponse qui a modifié quelque chose, vous voyez une ligne, comme « Changed 3 files · memory +1 · 2 questions », avec « What changed » (la liste des fichiers, entrées de mémoire et compétences) et Undo. Undo demande d’abord, puis remet le code de chaque app tel qu’il était avant cette exécution et oublie les entrées de mémoire que l’exécution a enregistrées. Vos chats et fichiers envoyés restent. Une compétence enregistrée par l’exécution, une entrée qui en a remplacé une plus ancienne, ou une entrée qu’il a retirée (« memory −1 ») n’est pas annulée ici ; modifiez-les dans Memory and skills. Les paramètres de projet d’une app ont aussi des Checkpoints : des points enregistrés du code de l’app, que Molfar crée avant de modifier l’app. Vous pouvez ajouter les vôtres avec « Save checkpoint », et Restore demande d’abord. Chaque restauration est elle-même enregistrée, elle peut donc être annulée.

## Mémoire et compétences

« Memory and skills » se trouve dans le menu ⋯ en haut du chat. Il s’ouvre sous forme de cartes : About you and everything, une carte par projet qui a une mémoire, Skills, My commands (vos propres prompts du dossier des commandes), Templates et l’inspecteur de prompts ; une carte ouvre son éditeur, et Back revient aux cartes. La zone de recherche au-dessus des cartes cherche dans toute la mémoire. La mémoire contient ce qu’il garde d’un chat à l’autre ; il propose des entrées et n’en enregistre une que si vous êtes d’accord. Demandez-lui d’oublier quelque chose et il montre l’entrée avec « Remove », « Later » et « Keep » ; seul « Remove » la supprime. Les compétences sont de courtes instructions pour un type de travail ; « New skill » en écrit une et « Improve with Molfar » l’affine. Voir [[projects-and-chats]] pour celles propres à un projet.

### La boîte de réception

La cloche en haut de la page contient ce qui vous attend, avec un nombre quand quelque chose attend. Une carte qui propose une entrée de mémoire ou une compétence a trois réponses : « Save », « Later » et « Skip ». « Later » laisse la proposition dans la boîte de réception, tout comme une carte à laquelle personne n’a répondu et une suggestion que Molfar fait après une longue tâche.

- Une entrée de mémoire peut être modifiée avant d’être enregistrée. Une compétence est montrée en entier, ou sous forme de diff quand elle modifie une compétence que vous avez déjà, et elle est enregistrée telle qu’elle est montrée. Pour la changer, ignorez-la et dites à Molfar ce qu’il faut corriger.
- « Skip » est mémorisé, donc Molfar ne ramène pas la même proposition. « Skip all » vide la liste.
- Un chat qui s’est terminé pendant que vous étiez dans un autre chat attend aussi dans la boîte de réception, avec « Open » et « Dismiss ». La liste des chats le marque de la même façon.

## Bon à savoir

- Petits modèles ou modèles gratuits : « Mode petit modèle » dans Paramètres, Molfar, envoie un prompt plus court.
- L’inspecteur de prompts (menu ⋯ en haut) montre ce qui a réellement été envoyé au modèle. Son total avec « ≈ » est la propre estimation du moteur, comptée large ; « in / out » est ce que le fournisseur a compté. L’aperçu du prompt de Roleplay compte avec une autre méthode, et affiche donc un nombre plus bas pour le même prompt.
- Les longs chats peuvent être condensés en un résumé avec « Compact conversation » ou `/compact`.
- Les mots utilisés ici sont expliqués dans [[glossary]].
