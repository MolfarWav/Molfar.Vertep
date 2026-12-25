<!-- source: d04a16b8f1c7 -->
# Transportez vos conversations et jouez sur un téléphone

Quelle voie choisir quand vous voulez vos conversations sur un téléphone, sur un autre ordinateur ou dans une autre copie de Molfar Vertep. Les mêmes questions se trouvent dans le menu du compte, « Téléphone et autres appareils ».

## De quelle voie ai-je besoin ?

| Ce que vous voulez | Ce qu’il faut faire |
|---|---|
| Jouer sur un téléphone, l’ordinateur reste allumé | Ouvrir le Molfar Vertep de l’ordinateur sur le téléphone. Rien n’est déplacé. |
| Jouer sur un téléphone Android sans l’ordinateur | Installer l’app Android, puis utiliser Synchro. |
| Déménager vers un autre ordinateur | Utiliser Synchro. |
| Passer de `Molfar-Vertep.bat` à l’app de bureau | L’app de bureau ouvre les mêmes conversations. Rien n’est déplacé. |
| Garder une copie au cas où quelque chose casserait | Exporter un fichier de sauvegarde. |

## Sur un téléphone, pendant que l’ordinateur est allumé

1. Sur l’ordinateur, ouvrez Paramètres, « Serveur » et activez « Autoriser les autres appareils de mon réseau ». Un code QR apparaît.
2. Pointez l’appareil photo du téléphone vers le code. Les deux doivent être sur le même Wi-Fi.
3. Connectez-vous avec le même nom et le même mot de passe.

Ce sont les mêmes conversations : ce que vous écrivez sur le téléphone se retrouve aussitôt sur l’ordinateur. Cela marche aussi sur un iPhone. Quand l’ordinateur dort ou que Molfar Vertep est arrêté, le téléphone ne peut pas l’atteindre.

## Sur un téléphone Android, sans l’ordinateur

1. Sur le téléphone, installez l’app Android : le fichier `.apk` sur la page des versions sur GitHub. Créez un compte dedans.
2. Sur l’ordinateur, ouvrez « Synchroniser les appareils » dans le menu du compte, connectez-vous avec Google et appuyez sur « Envoyer ».
3. Sur le téléphone, ouvrez « Synchroniser les appareils », connectez-vous avec le même compte Google et appuyez sur « Récupérer ».

Dès lors, appuyez sur « Envoyer » là où vous vous arrêtez et sur « Récupérer » là où vous continuez. Il n’existe pas d’app pour iPhone.

## Vers un autre ordinateur, ou une autre copie sur celui-ci

1. Dans l’ancienne copie, ouvrez « Synchroniser les appareils » et connectez-vous avec Google. Sans Google, choisissez un dossier que les deux copies peuvent ouvrir : une clé USB ou un dossier partagé.
2. Pour emporter aussi vos clés API, activez-les sous « Ce qui circule » et définissez une phrase secrète. Sinon vous saisissez à nouveau les clés.
3. Appuyez sur « Envoyer » et attendez que ce soit terminé.
4. Dans la nouvelle copie, créez un compte et ouvrez « J'ai déjà des conversations ailleurs » sur l’écran d’accueil. Reliez le même compte ou dossier Google et appuyez sur « Récupérer ».

Faites l’étape 4 avant d’installer des apps dans la nouvelle copie : alors elle ne vous demande rien. Si elle demande quelle version garder, choisissez « Prendre celle synchronisée ». L’ancienne copie garde tout. Après le déménagement, chaque copie a ses propres nouvelles conversations jusqu’à la prochaine synchro.

## De Molfar-Vertep.bat vers l’app de bureau

Au premier démarrage, l’app de bureau trouve la copie que vous lancez avec `Molfar-Vertep.bat` et propose d’ouvrir ses conversations. Rien n’est copié : les deux façons de démarrer travaillent alors avec le même dossier. Lancez-la d’une seule façon à la fois.

Si vous avez choisi « Start empty », ou si votre copie est ailleurs, faites un clic droit sur l’icône près de l’horloge et choisissez « Folder with my chats… ». Vous pouvez aussi y revenir au dossier habituel.

## Un fichier de sauvegarde

Paramètres, « Sauvegarde », « Exporter le profil » produit un seul fichier. Il contient un profil de jusqu’à 512 Mo. Un profil plus gros, généralement à cause de nombreuses images, ne rentre pas : utilisez Synchro.

Voir aussi [[devices]], [[desktop-app]].
