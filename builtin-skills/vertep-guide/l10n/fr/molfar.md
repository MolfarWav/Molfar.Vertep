<!-- source: a1a0921d14dc -->
# Molfar, votre agent

Molfar est l’agent IA intégré à Molfar Vertep. Tout ici est constitué de simples fichiers, et il modifie ces fichiers pour vous. Lisez cette page si vous voulez changer quelque chose dans vos apps et ne voulez pas le faire à la main.

## Où il vit

Ouvrez la ligne « Molfar » de la page d’accueil. Il a son propre onglet, la page de l’agent. Écrivez dans la zone et appuyez sur Entrée pour envoyer (sur un téléphone, Entrée crée une nouvelle ligne et le bouton fléché envoie). Tapez `/` pour les commandes et modèles, ou `@` pour nommer un fichier, un personnage, un livre de lore ou un préréglage afin qu’il examine exactement celui-là.

Avec une app ouverte, « Scinder » place Molfar à gauche et l’app en direct à droite, pour que vous la regardiez changer pendant que vous demandez. Sur un téléphone, il est simplement un autre onglet.

## Ce qu’il peut faire

- Modifier une app : ses écrans, son comportement, ses couleurs, sa disposition.
- Créer une nouvelle app à partir d’une base, puis la développer avec vous.
- Modifier des données dans les apps, par exemple les cartes de personnage et les livres de lore, même très grands.
- Ajouter des plugins et changer des thèmes.
- Générer des images avec les modèles d’image que vous avez configurés.
- Garder des notes, et proposer des entrées de mémoire et des compétences.
- Si vous êtes administrateur, aider avec les comptes et les réglages du serveur. Chaque changement de ce type attend votre approbation.

Il regarde avant de modifier, travaille par petites étapes, vérifie son travail et termine par un court rapport de ce qui a changé et comment l’annuler.

## Ce qu’il demande d’abord

- **Demandes importantes ou peu claires.** Pour une nouvelle app ou une grosse fonctionnalité, il pose d’abord quelques questions avec des options.
- **Fichiers protégés.** Par défaut, les fichiers source d’une app et sa page principale sont protégés, ainsi que ses propres instructions permanentes et le fichier des paramètres du modèle. Une carte demande « Autoriser » ou « Ne pas autoriser », et la réponse ne vaut que pour cette seule demande. Vous modifiez la liste dans Paramètres, Molfar.
- **Coût.** Avant une grosse tâche, une génération de test payante ou une image payante, il montre une estimation et attend votre accord. Modifiez ceci dans Paramètres, Molfar, Contrôles de coût.
- **Commandes shell.** Selon le mode, ci-dessous.
- **Une tâche très longue.** Tous les 150 appels d'outils, il demande s'il doit continuer ; « Stop » l'amène à signaler ce qui est fait et ce qui reste. Quand les contrôles de coût sont désactivés, il ne demande pas.

Il s'arrête aussi de lui-même lorsqu'il tourne en rond : le même appel avec la même réponse est refusé à partir de la cinquième fois, et après de nombreux refus, l'exécution se termine par une ligne l'indiquant. Ce qu'il a modifié reste.

## Mode

Le sélecteur de mode dans l’en-tête décide ce qu’il peut faire sans demander :

- **Complet** planifie d’abord les gros changements, puis modifie et exécute des commandes.
- **Accepter** saute l’étape de plan et demande avant chaque commande shell.
- **Plan** ne fait que lire et planifier, et ne change rien. Après un plan, « Appliquer la proposition » quitte le mode et l’exécute.

## Comment annuler

Sous une réponse qui a modifié une app, vous voyez « Modifié <app> · N fichiers · Annuler ». Annuler demande d’abord confirmation, puis remet le code de l’app tel qu’il était avant ce passage. Vos chats et téléversements restent. La page de projet d’une app a aussi des Points de contrôle : des points enregistrés du code de l’app, que Molfar prend avant de modifier l’app. Vous pouvez ajouter les vôtres avec « Enregistrer un point de contrôle », et Restaurer demande d’abord confirmation. Chaque restauration est elle-même enregistrée, donc elle peut être annulée.

## Mémoire et compétences

Le bouton cerveau ouvre « Mémoire et compétences ». La mémoire contient ce qu’il garde entre les chats ; il propose des entrées et n’en enregistre une que lorsque vous êtes d’accord. Les compétences sont de courtes instructions pour un type de tâche ; « Nouvelle compétence » en écrit une et « Améliorer avec Molfar » la peaufine. Voir [[projects-and-chats]] pour celles propres à un projet.

### La boîte de réception

Une carte qui propose une entrée de mémoire ou une compétence a trois réponses : « Save », « Later » et « Skip ». « Later » laisse la proposition dans l’onglet « Mailbox » de « Mémoire et compétences », tout comme une carte restée sans réponse et une suggestion que Molfar fait après une longue tâche. Un nombre sur le bouton cerveau indique combien attendent ; quand quelque chose attend, le bouton s’ouvre sur l’onglet « Mailbox ».

- Une entrée de mémoire peut être modifiée avant d’être enregistrée. Une compétence est montrée en entier, ou sous forme de diff lorsqu’elle modifie une compétence que vous avez déjà, et elle est enregistrée telle qu’elle est montrée. Pour la changer, ignorez-la et dites à Molfar quoi corriger.
- « Skip » est retenu, donc Molfar ne ramène pas la même proposition. « Skip all » vide la liste.
- Un chat terminé pendant que vous étiez dans un autre chat attend aussi dans l’onglet « Mailbox », avec « Open » et « Dismiss ». La liste des chats le signale de la même façon.

## Bon à savoir

- Petits modèles ou modèles gratuits : le « Mode petit modèle » dans Paramètres, Molfar envoie un prompt plus court.
- Le bouton œil, l’inspecteur de prompt, montre ce qui a réellement été envoyé au modèle. Son total avec « ≈ » est l’estimation du moteur lui-même, comptée au plus haut ; « in / out » est ce que le fournisseur a compté. L’aperçu du prompt de Roleplay compte avec une autre méthode, donc il montre un nombre inférieur pour le même prompt.
- Les longs chats peuvent être repliés en un résumé avec « Compacter la conversation » ou `/compact`.
- Les mots utilisés ici sont expliqués dans [[glossary]].
