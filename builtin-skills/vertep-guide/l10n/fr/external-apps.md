<!-- source: f3dcb085e166 -->
# Accès pour les apps externes

Une autre app d’IA sur votre ordinateur, comme Claude Desktop ou Claude Code, peut lire vos cartes de personnage depuis Molfar Vertep. Utilisez-le pour discuter ou vérifier une carte là-bas sans recopier les textes à la main. C’est désactivé tant que vous ne l’activez pas. L’app lit et, si vous le permettez, peut vous demander une modification ; elle ne modifie rien d’elle-même.

## L’activer

1. Ouvrez les Paramètres et choisissez **Serveurs MCP**. Seul l’administrateur voit le bloc **Accès pour les apps externes**.
2. Cochez **Autoriser les apps externes à lire**.
3. Appuyez sur **Ajouter une app**, donnez-lui un nom, choisissez la durée de l’accès (1, 7, 30 ou 90 jours) et si elle peut aussi lire les lorebooks. Puis appuyez de nouveau sur **Ajouter une app**.
4. Sous **Configurer**, copiez le texte pour votre app. Pour Claude Desktop, ajoutez-le à son fichier de configuration et redémarrez Claude Desktop. Pour Claude Code, lancez la commande dans un terminal.

Molfar Vertep doit tourner pendant que l’autre app lit. Les deux tournent sur le même ordinateur ; un téléphone ou un autre ordinateur ne peut pas s’en servir.

## Ce que l’app peut lire

- La liste de vos cartes : noms et tags.
- Les champs d’une carte, quelques-uns à la fois.
- Les entrées des lorebooks, si vous l’avez permis.

Elle ne reçoit jamais les chats, le livre de monde propre à un chat, la mémoire, les habitudes, les clés d’API ni vos fichiers.

## La laisser demander une modification

Sous le nom de l’app se trouve un réglage séparé, **Peut demander à modifier les cartes**. Il est désactivé pour toutes les apps tant que vous ne le cochez pas. L’app peut alors demander à modifier un champ de texte d’une carte à la fois, par exemple le scénario. Le nom, les étiquettes, les messages d’accueil, les lorebooks, les habitudes, l’Âme et les images restent hors de portée.

1. Quand une app demande, le bouton **Modifications à examiner** apparaît dans la barre du haut. La même liste s’ouvre depuis les Paramètres, **Serveurs MCP**.
2. Lisez la modification : les mots retirés sont barrés, les nouveaux soulignés. Les caractères invisibles apparaissent sous forme de codes, comme U+200B. Lisez-la même si vous l’avez demandée vous-même : une app peut être trompée par un texte qu’elle a lu.
3. Appuyez sur **Appliquer cette modification**, **Refuser** ou **Refuser et ne plus laisser cette app demander**.

- Une demande attend 30 minutes et une app peut en avoir 3 en attente. Fermer Molfar Vertep les efface.
- Si la carte a changé après la demande, rien n’est écrit et l’app doit redemander.
- **Annuler la modification** rétablit l’ancien texte pendant presque une heure après l’application.

## L’arrêter

- **Retirer l'accès** à côté du nom de l’app l’arrête aussitôt. Pour redonner l’accès, ajoutez l’app à nouveau.
- Décocher **Autoriser les apps externes à lire** met toutes les apps en pause et garde la liste.
- L’accès prend aussi fin à sa date.

La ligne indique quand l’app a lu quelque chose pour la dernière fois.

## Coût

Molfar Vertep ne facture rien pour cela et n’appelle aucun modèle. Mais ce que lit l’autre app part chez son propre fournisseur de modèles, qui peut vous le facturer ou le décompter de votre forfait.

> L’autre sens, les outils que Molfar Vertep appelle lui-même, c’est la liste au-dessus de ce bloc. Voir [[settings]].
