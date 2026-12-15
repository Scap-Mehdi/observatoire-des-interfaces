# Observatoire des interfaces

Extension Manifest V3 pour Chrome et Firefox 126 ou ultérieur. Version 0.2.0.

## Contribuer à l’Observatoire

1. Capturez une page, choisissez une étiquette et notez votre observation. Le cercle reste facultatif.
2. Cliquez sur **Contribuer à l’Observatoire**. Un onglet local présente le PNG annoté. Fermez cet onglet pour abandonner le brouillon.
3. Cliquez sur **Ouvrir le formulaire prérempli**. Le [site](https://darkpattern.placedelinfo.org/contribuer) s’ouvre dans un nouvel onglet. La capture, l’adresse sans paramètres, la date UTC, l’étiquette et le texte passent dans le formulaire par messagerie locale du navigateur. Si le transfert est bloqué, téléchargez le PNG depuis le brouillon et importez-le dans le formulaire. Fermez ensuite le brouillon.
4. Masquez les informations personnelles sur l’image **et dans la légende**. Corriger le texte du formulaire ne change pas la légende déjà dessinée. Vérifiez le chemin de la page, complétez le contexte et indiquez votre degré de certitude.
5. Choisissez séparément si vous autorisez la publication après modération. Cochez la confirmation et cliquez sur **Transmettre mon observation** pour envoyer. Conservez les codes remis par le site pour le suivi et le retrait.

## Installation locale

[Télécharger le ZIP de la dernière version](https://github.com/Scap-Mehdi/observatoire-des-interfaces/releases/latest/download/observatoire-des-interfaces.zip) · [Notes de version et empreinte SHA-256](https://github.com/Scap-Mehdi/observatoire-des-interfaces/releases/latest)


Téléchargez ou clonez le dépôt et décompressez l'archive si nécessaire. Les fichiers `manifest.json`, `popup.html`, `popup.css`, `popup.js`, `draft.html` et `draft.js` doivent rester dans le même dossier.

### Chrome

1. Ouvrez `chrome://extensions` et activez le mode développeur.
2. Cliquez sur **Charger l'extension non empaquetée** et sélectionnez le dossier contenant `manifest.json`.
3. Épinglez l'extension depuis le menu des extensions. Ouvrez `https://example.org/` et cliquez sur son icône.
4. Chrome peut afficher un avertissement non bloquant sur la clé `browser_specific_settings`, réservée à Firefox. Ne retirez pas la permission `activeTab`.

### Firefox 126+

1. Vérifiez la version dans `about:support`.
2. Ouvrez `about:debugging#/runtime/this-firefox`.
3. Cliquez sur **Charger un module complémentaire temporaire**, puis choisissez `manifest.json`.
4. Ouvrez `https://example.org/` et cliquez sur l'icône de l'extension. Le chargement temporaire disparaît au redémarrage de Firefox. Une installation durable exige une signature Mozilla.

## Utilisation et recette manuelle (dans chaque navigateur)

1. Sur une page HTTP(S), cliquez sur **Capturer**. Comparez l'aperçu avec la partie visible de l'onglet. Faites défiler avant une nouvelle capture pour vérifier que seule la zone visible est saisie.
2. Glissez sur l'image pour dessiner une ellipse rouge. Tracez à nouveau, puis testez **Effacer le cercle**. Sur un écran haute densité ou avec zoom, vérifiez l'alignement du cercle.
3. Sélectionnez une étiquette : « Fausse urgence », « Présélection et mauvais défauts » ou « Aucun piège observé ». Ces trois entrées sont la sélection initiale fournie, pas une reproduction exhaustive d'un Atlas externe.
4. Ajoutez une observation avec accents, retours à la ligne et un mot long. Téléchargez le PNG. Ouvrez-le : la capture native, l'ellipse éventuelle, l'étiquette, le texte, la date UTC et l'adresse de la page doivent être lisibles. Un seul cercle est conservé. Le tracé requiert une souris, un pavé tactile ou un écran tactile.
5. Saisissez votre propre adresse de test. Téléchargez le `.eml`, sans changer l'annotation depuis l'export PNG. Ouvrez-le dans Thunderbird ou un autre client compatible EML. Vérifiez le destinataire, l'objet, les accents et l'unique pièce jointe `observation.png`. Enregistrez cette pièce jointe et comparez-la au PNG téléchargé (SHA-256 identique). L'en-tête `X-Unsent: 1` signale un message non envoyé, mais son traitement dépend du client : au besoin, utilisez la fonction Modifier comme nouveau message, ou créez un nouveau brouillon et joignez le PNG. Ne cliquez pas sur Envoyer pour cette recette.
6. Testez une adresse invalide et l'export sans étiquette. Vérifiez qu'un message s'affiche et que le fichier n'est pas produit.
7. Ouvrez `about:blank` ou `chrome://settings`, selon le navigateur. Cliquez sur Capturer : un refus ou un message d'erreur doit s'afficher. Certaines pages HTTPS privilégiées peuvent également être refusées par le navigateur.
8. Fermez puis rouvrez le popup : la capture et l'annotation doivent avoir disparu. Le popup peut se fermer dès qu'il perd le focus, y compris selon le comportement du dialogue de téléchargement du navigateur. Les fichiers déjà exportés restent sur disque. Une nouvelle capture réussie remplace la précédente.

### Contrôle de la pièce jointe sans envoi

Sur macOS ou Linux avec Python 3, depuis le dossier des deux fichiers téléchargés :

```sh
python3 - <<'PY'
from email import policy
from email.parser import BytesParser
from pathlib import Path
import hashlib
msg = BytesParser(policy=policy.default).parsebytes(Path('observation.eml').read_bytes())
attachments = list(msg.iter_attachments())
assert len(attachments) == 1
assert attachments[0].get_content_type() == 'image/png'
assert attachments[0].get_filename() == 'observation.png'
png = Path('observation.png').read_bytes()
assert attachments[0].get_payload(decode=True) == png
print('PNG identique :', hashlib.sha256(png).hexdigest())
PY
```

## Confidentialité et limites

- Une seule permission, `activeTab`. Ni permission globale, ni `tabs`, ni `downloads`, ni script injecté, ni stockage persistant. Le script JavaScript est local et externe au HTML.
- L’ouverture du formulaire charge le site par HTTPS. Le contenu du brouillon reste en mémoire dans les onglets et ne figure pas dans l’URL. Seul un identifiant aléatoire temporaire figure dans le fragment. Aucun envoi automatique de capture ou de courriel.
- L'adresse légendée exclut les identifiants URL, la requête et le fragment. Le chemin et les pixels peuvent néanmoins contenir des informations confidentielles. Vérifiez avant d'exporter ou de transmettre.
- L'étiquette décrit l'observation de l'utilisateur, pas une qualification juridique automatique. « Aucun piège observé » ne garantit pas l'absence de pièges.
- Le PNG est un document annoté, pas une preuve d'intégrité certifiée ni une capture horodatée par un tiers.
- Le destinataire doit être une adresse ASCII unique. Les adresses internationalisées ne sont pas prises en charge.
- L'extension cible les pages HTTP(S) accessibles. Les navigateurs peuvent refuser certaines pages internes ou protégées, et limiter la fréquence des captures. Les captures très grandes peuvent dépasser les limites Canvas.
- Pour distribution en boutique, prévoir la signature, les métadonnées et déclarations requises par chaque boutique.

## Références techniques

- [MDN : permission activeTab](https://developer.mozilla.org/fr/docs/Mozilla/Add-ons/WebExtensions/activeTab_permission)
- [MDN : tabs.captureVisibleTab](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/tabs/captureVisibleTab)
- [Chrome : Tabs API](https://developer.chrome.com/docs/extensions/reference/api/tabs)

## Vérification du transfert 0.2.0

Test automatisé sous Chromium avec l’extension décompressée, capture simulée et formulaire de test. Vérifications du PNG, du préremplissage, de la suppression des paramètres d’URL, des cases vierges et de l’absence de requête POST. La capture native et le transfert sous Firefox restent à vérifier.

## Vérification de la version 0.1.0

La syntaxe JavaScript et le manifeste ont été contrôlés. Un essai automatisé de l'interface dans Chromium, avec une API de capture simulée, a validé le tracé, la légende PNG, les exports, l'identité binaire de la pièce jointe, les refus et la remise à zéro de l'interface. L'installation réelle et la capture native restent à vérifier dans Chrome et Firefox selon la recette ci-dessus. L'ouverture dans un client de messagerie réel reste également à tester.

## Publier une version

Après les tests, augmentez la version au format X.Y.Z dans `manifest.json` sur `main`. GitHub Actions contrôle les fichiers, produit le ZIP et son empreinte, puis crée le tag vX.Y.Z et la publication. Le workflow peut être relancé depuis Actions → Publier l’extension. Une publication existante reste inchangée. Si des fichiers sont ajoutés à l’extension, mettez aussi à jour la liste des fichiers du workflow. La distribution sur les boutiques reste séparée.
