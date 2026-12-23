<p align="center">
  <img src="docs/logo.svg" width="96" alt="Logo de PIAno">
</p>

<h1 align="center">PIAno</h1>

<p align="center">
  <b>Des évaluations des facteurs relatifs à la vie privée, une touche à la fois.</b><br>
  Loi 25 (Québec), LPRPDE et LPRPS de l'Ontario dans un seul fichier HTML hors ligne, en français et en anglais :<br>
  des étapes guidées, les questions de chaque loi, les risques, une décision et un rapport à monter sur la page, puis à terminer dans Word.
</p>

<p align="center">
  <a href="https://github.com/dboudreau00/PIAno/actions/workflows/ci.yml"><img src="https://github.com/dboudreau00/PIAno/actions/workflows/ci.yml/badge.svg" alt="ci"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/dboudreau00/PIAno" alt="licence"></a>
  <img src="https://img.shields.io/badge/d%C3%A9pendances-aucune-22c55e" alt="aucune dépendance">
  <img src="https://img.shields.io/badge/r%C3%A9seau-aucun-22c55e" alt="aucun accès réseau">
</p>

<p align="center">
  <img src="docs/screenshots/17-document-fr.png" width="900" alt="L'onglet Document de PIAno en français : les sections du rapport à gauche, le rapport lui-même comme une page où l'on écrit, et à droite les exportations Word, PDF et Excel avec la mise en page">
</p>

<p align="center"><a href="README.md">Read in English</a></p>

## Sommaire

- [Pourquoi](#pourquoi)
- [Ce que fait PIAno](#ce-que-fait-piano)
- [Démarrage rapide](#démarrage-rapide)
- [Déroulement d'une évaluation](#déroulement-dune-évaluation)
- [Monter le document](#monter-le-document)
- [Cadres](#cadres)
- [Ce que vous obtenez](#ce-que-vous-obtenez)
- [Approbations et preuve](#approbations-et-preuve)
- [Vérification](#vérification)
- [Vos propres cadres](#vos-propres-cadres)
- [Confidentialité et sécurité](#confidentialité-et-sécurité)
- [Accessibilité et navigateurs](#accessibilité-et-navigateurs)
- [Limites](#limites)
- [Questions fréquentes](#questions-fréquentes)
- [Développement](#développement)
- [Contribuer, sécurité et licence](#contribuer-sécurité-et-licence)

Le guide complet, avec les captures d'écran, est en anglais dans
[README.md](README.md). Cette page en reprend l'essentiel.

L'interface s'inspire du piano. L'en-tête est en laque noire dans les deux
thèmes, et l'onglet ouvert ressort en ivoire. Une réponse choisie s'inverse
comme une touche enfoncée, avec un petit point pour Oui, En partie ou Non. Les
cadres sont dessinés comme des touches, et les matrices de risques vont de
l'ivoire à l'ébène. Il y a deux thèmes, ivoire et ébène, et en dehors de ces
points et des couleurs propres au document, la page est en noir et blanc.

## Pourquoi

Depuis septembre 2023, une entreprise visée par la loi québécoise sur le secteur
privé doit évaluer les facteurs relatifs à la vie privée de tout projet
d'acquisition, de développement ou de refonte d'un système qui contient des
renseignements personnels, ainsi que toute communication de renseignements
personnels à l'extérieur du Québec. La LPRPDE et la LPRPS de l'Ontario n'exigent
pas d'évaluation pour chaque projet, mais l'évaluation est la façon habituelle de
démontrer qu'une nouvelle utilisation de renseignements personnels les respecte.

Ce qui existe le plus souvent, c'est un gabarit Word : quarante questions que
personne ne peut rattacher à un article, un tableau de risques copié du projet
précédent et une approbation qui se résume à un nom tapé au bas de la page.
Personne ne peut dire quelle version le responsable de la protection des
renseignements personnels a approuvée, ni si les réponses ont changé depuis.

Avec PIAno, l'évaluation devient la preuve. Vous la remplissez dans un seul
fichier HTML, en français ou en anglais, et vous obtenez un rapport Word dans
l'une ou l'autre langue, un registre des risques, un inventaire des
renseignements et un historique chaîné de chaque version approuvée, que
quelqu'un d'autre peut vérifier.

## Ce que fait PIAno

**Des étapes qui montrent ce qui reste à faire.** Chaque onglet mène au suivant,
un crochet marque ceux qui sont terminés, et la liste avant l'approbation ouvre
ce qui manque encore. Un exemple complet, à un clic de l'accueil, montre à quoi
ressemble une évaluation terminée.

**Le tri préliminaire d'abord.** Chaque cadre commence par deux ou trois
questions qui déterminent s'il s'applique. Le cadre Loi 25 pour les systèmes ne
s'applique que si ses trois réponses sont Oui. Les autres s'appliquent dès
qu'une réponse est Oui. Un cadre qui ne s'applique pas sort des exigences, et le
rapport l'indique.

**Les questions de chaque loi, avec l'article.** Cinquante-deux questions dans
quatre cadres, chacune avec sa référence (art. 3.3, ann. 1, 4.7, Règl. de l'Ont.
329/04, par. 6(3)), une explication en termes simples et le risque à inscrire si
la réponse est Non. Répondez Oui, En partie, Non ou S. O., ajoutez une note et
transformez un écart en risque d'un seul clic. Affichez seulement les questions
sans réponse ou les écarts, ou passez à la prochaine question ouverte.

**Un inventaire qui sert à la proportionnalité.** Choisissez les renseignements
courants dans une liste ou ajoutez les vôtres, puis écrivez dans le tableau : la
catégorie, la sensibilité, la finalité, la source, la durée de conservation,
l'emplacement, qui y a accès et à qui ils sont communiqués. Notez
le nombre de personnes concernées, le support et le lieu de conservation : les
facteurs auxquels la profondeur d'une évaluation selon la Loi 25 doit
correspondre.

**Les communications à l'extérieur du Québec, une destination à la fois.** Pour
chaque destinataire, notez les finalités, les renseignements communiqués, leur
sensibilité, les mesures de protection, y compris contractuelles, le régime
juridique à destination, l'existence d'une entente écrite et la conclusion :
protection adéquate ou non. Ce sont les quatre facteurs et les deux conditions
de l'article 17.

**Les risques avant et après les mesures.** Cotez la probabilité et l'impact de
1 à 3, inscrivez les mesures, un responsable, une échéance et la cote après les
mesures. Deux matrices 3 sur 3 montrent la position des risques avant et après.
Des risques courants, avec les mesures qui les accompagnent d'habitude, peuvent
être choisis dans une liste, puis adaptés.

**Une conclusion et une approbation.** Rédigez le sommaire, choisissez Aller de
l'avant, Aller de l'avant sous conditions ou Ne pas aller de l'avant, précisez
les conditions et la date de la prochaine révision, et nommez le responsable du
projet et le responsable de la protection des renseignements personnels. Une
liste indique ce qui reste à faire avant l'approbation.

**Un document à monter, puis à modifier.** Le rapport est une page où l'on écrit.
Déplacez, renommez, masquez ou ajoutez des sections, écrivez entre les tableaux,
et réglez la page couverture, le logo et le format. Exportez-le dans Word avec de
vrais titres, listes, table des matières et en-têtes de tableau répétés,
imprimez-le, ou envoyez les registres dans Excel.

**Des versions vérifiables.** L'approbation calcule l'empreinte de toute
l'évaluation dans une nouvelle version chaînée à la précédente. Si quoi que ce
soit change ensuite, PIAno affiche Modifiée depuis la version N jusqu'à
l'approbation d'une nouvelle version. La page Vérifier, ou `node verify.mjs`,
recalcule chaque empreinte à partir du fichier seul.

**Français et anglais, séparément.** L'interface suit la langue du navigateur
jusqu'à ce que vous choisissiez, et la langue du rapport se choisit à part : une
équipe qui travaille en anglais peut remettre un rapport en français à la
Commission d'accès à l'information.

## Démarrage rapide

1. Prenez `piano.html` à la racine de ce dépôt. Chaque version publiée le joint
   aussi, avec `verify.mjs` et un fichier `SHA256SUMS`.
2. Ouvrez-le dans un navigateur. Rien à installer, aucun serveur.
3. Appuyez sur Ouvrir l'exemple pour parcourir une évaluation terminée. Pour
   commencer la vôtre, nommez le projet, gardez cochés les cadres utiles et
   appuyez sur Créer l'évaluation.

Les évaluations sont enregistrées dans le navigateur au fur et à mesure. Tout
sauvegarder, à l'accueil, les réunit dans un seul fichier, et Importer une
évaluation les ramène sur n'importe quel poste.

## Déroulement d'une évaluation

1. **Projet.** Décrivez le projet et ses finalités, nommez les responsables et
   ajoutez ou retirez des cadres.
2. **Tri préliminaire.** Répondez aux questions. Chaque cadre indique
   S'applique, Ne s'applique pas ou À déterminer.
3. **Renseignements.** Notez les facteurs de proportionnalité et dressez
   l'inventaire.
4. **Exigences.** Répondez aux questions des cadres retenus. Un Non ou un En
   partie devient un risque d'un clic, ou reçoit une note.
5. **Communications.** Pour la Loi 25, évaluez chaque destination à l'extérieur
   du Québec.
6. **Risques.** Cotez chaque risque avant et après les mesures et donnez-lui un
   responsable.
7. **Conclusion.** Décidez, précisez les conditions et la prochaine révision, et
   approuvez. La nouvelle version est chaînée à la précédente.
8. **Document.** Disposez le rapport, écrivez ce que les tableaux ne disent pas,
   et exportez-le vers Word, PDF ou Excel, en français ou en anglais.

## Monter le document

L'onglet Document présente le rapport comme une page. Il est monté à partir de
l'évaluation : les tableaux sont donc toujours à jour, et tout ce qui les entoure
vous appartient.

- **Écrivez sur la page.** Le sommaire, la description, les finalités et les
  conditions sont les mêmes textes que dans les autres onglets. Chaque section
  accepte aussi une introduction, et le texte collé depuis Word ou une page Web
  garde ses listes et son gras.
- **Disposez les sections.** Glissez-les ou utilisez les flèches, décochez celles
  dont le lecteur n'a pas besoin, et renommez un titre en écrivant par-dessus.
  Complet contient toute l'évaluation. Abrégé tient en quelques pages pour les
  personnes qui décident : le sommaire, le projet, le plan d'action, la décision
  et les approbations.
- **Ajoutez des sections.** Partez d'une section vide, ou de Personnes consultées,
  Circulation des renseignements, Solutions de rechange examinées, Mesures de
  sécurité ou Annexe. Chacune s'ouvre à sa place habituelle, avec un rappel de ce
  qu'il faut y écrire.
- **Réglez la mise en page.** La langue, le format Lettre ou A4, la page
  couverture, la table des matières, les titres numérotés, les lignes de
  signature, le format paysage pour les grands tableaux, une couleur, un logo et
  une mention comme Confidentiel. Utiliser pour les prochaines évaluations garde
  ces choix, avec l'organisation et le responsable.

<p align="center"><img src="docs/screenshots/18-word.png" width="900" alt="Quatre pages du fichier Word exporté : la page couverture, le sommaire, les risques et la décision avec les lignes de signature"><br>Le fichier Word, tel que Word le met en page (exemple en anglais)</p>

Le fichier Word est fait pour être travaillé. Les titres de section utilisent le
style Titre 1 : le volet de navigation, la numérotation et un seul changement de
style les atteignent tous. Les listes sont des listes Word, les en-têtes de
tableau se répètent à chaque page, l'orthographe est vérifiée dans la langue du
rapport, et le pied de page porte l'état d'approbation et les numéros de page. La
table des matières est faite de liens. Pour y ajouter les numéros de page,
cliquez dessus et choisissez Mettre à jour la table : un fichier qui le ferait
seul obligerait Word à poser une question à l'ouverture.

Un document dit ce qu'il omet. Si vous masquez les risques avant d'envoyer le
rapport, sa dernière ligne l'indique.

## Cadres

| Cadre | Loi | Obligation | S'applique si | Questions |
|---|---|---|---|---|
| Loi 25 (Québec) : systèmes nouveaux ou modifiés | RLRQ, c. P-39.1, art. 3.3 et suivants | Obligatoire | Les 3 réponses sont Oui | 21 |
| Loi 25 (Québec) : communications à l'extérieur du Québec | RLRQ, c. P-39.1, art. 17 | Obligatoire | L'une des réponses est Oui | 8 |
| LPRPDE : secteur privé fédéral | LC 2000, ch. 5, par. 5(3) et ann. 1 | Recommandée | L'une des réponses est Oui | 12 |
| LPRPS de l'Ontario : renseignements personnels sur la santé | LO 2004, chap. 3, annexe A, et Règl. de l'Ont. 329/04 | Recommandée | L'une des réponses est Oui | 11 |

Un cadre reste retenu tant que le tri ne l'écarte pas. Une réponse vide ou Incertain
le laisse À déterminer, et ses questions restent dans les exigences :
un cas incertain est évalué plutôt qu'écarté. Les cadres reformulent chaque loi
en termes simples et citent les articles. Ils ne reproduisent pas le texte des
lois, ne constituent pas un avis juridique, et chacun rappelle de valider les
règles en vigueur avec un conseiller juridique. Le contenu de chaque cadre est
décrit dans [docs/FRAMEWORKS.md](docs/FRAMEWORKS.md).

## Ce que vous obtenez

| Fichier | Contenu |
|---|---|
| `report.docx` | Le document tel que vous l'avez monté, pour Word, dans la langue choisie |
| `registers.xlsx` | L'inventaire, les exigences, les communications et les risques, une feuille Excel chacun, avec des filtres et de vraies dates |
| `report.html` | Le même document sous forme de page, prêt à imprimer, chaque valeur saisie étant échappée |
| `report.md` | Le même document en Markdown |
| `risks.csv` | Une ligne par risque, pour l'importer dans un autre outil : cotes avant et après, mesures, responsable, échéance, état, exigence d'origine |
| `data-inventory.csv` | Une ligne par renseignement |
| `record.json` | La preuve d'approbation de la version courante et son SHA-256 |
| `assessment.json` | L'évaluation complète, pour la rouvrir, la déplacer ou la vérifier |
| `VERIFY.txt` | Comment vérifier l'ensemble |

Une preuve n'existe que pour une version approuvée. Les cellules CSV qu'un
tableur lirait comme une formule sont préfixées pour rester du texte.

## Approbations et preuve

Approuver crée une version : son numéro, l'heure, la décision, le nom du
responsable de la protection des renseignements personnels, un SHA-256 du
contenu complet de l'évaluation, l'empreinte de la version précédente et sa
propre empreinte. La vérification recalcule, à partir du fichier seul,
l'empreinte de chaque cadre, la chaîne des versions et l'empreinte du contenu de
la dernière version.

L'empreinte du contenu couvre tout ce que vous avez saisi, y compris les textes et
les titres écrits dans le document, ainsi que les cadres. Elle laisse de côté la
langue du rapport et la disposition du document : déplacer une section ne rouvre
pas une approbation. Les fichiers approuvés dans les versions précédentes se
vérifient toujours.

**Ce que l'approbation ne fait pas.** Elle rend une modification décelable, elle
ne l'empêche pas. Quiconque peut réécrire le fichier peut aussi en réécrire
toutes les empreintes. La chaîne prend sa valeur quand l'empreinte de la version
est consignée ailleurs, par exemple dans le billet, le registre ou le
procès-verbal où la décision est notée, puis comparée plus tard. L'empreinte porte
sur l'évaluation, et non sur un fichier Word qui en est tiré et que n'importe qui
peut modifier. Les heures viennent de l'horloge de l'appareil et les noms sont
ceux qui ont été saisis.
Les détails sont dans [docs/RECORD.md](docs/RECORD.md).

## Vérification

Dans la page, ouvrez Vérifier, collez l'empreinte consignée ailleurs si vous en
avez une et choisissez `assessment.json` ou `record.json`. Rien n'est envoyé.

Dans un terminal, avec Node 20 ou plus récent et `piano.html` à côté du script :

```
node verify.mjs assessment.json
node verify.mjs --expect=<empreinte consignée ailleurs> assessment.json
node verify.mjs record.json
```

Le script prend sa logique dans `piano.html` et vérifie donc avec le même code
que la page. Il se termine avec le code 0 si toutes les vérifications passent, 1
si l'une échoue et 2 en cas d'erreur d'utilisation.

## Vos propres cadres

Un cadre est un fichier JSON : un titre, un sommaire et un avertissement dans
les deux langues, des questions de tri avec une règle (`all` ou `any`) et des
sections de questions, chacune avec une référence, une aide et un risque.
Importez-le depuis l'accueil avec Importer un fichier de cadre. Il est validé
d'abord, chaque problème est listé avec son chemin, les clés inconnues sont
retirées et le texte qui contient des caractères de contrôle ou de direction est
refusé. Le format est décrit dans [docs/FRAMEWORKS.md](docs/FRAMEWORKS.md).

## Confidentialité et sécurité

- **Aucun accès réseau.** La page porte une politique de sécurité du contenu qui
  bloque toute requête, et le test de construction échoue si le fichier contient
  une adresse web ou un appel qui pourrait en faire une. Les seules adresses qui
  s'y trouvent sont les noms XML que les fichiers SVG et Office doivent porter, et
  rien ne les demande.
- **Vos données restent dans votre navigateur.** Les évaluations restent dans le
  stockage local du navigateur jusqu'à ce que vous les supprimiez. Si le
  navigateur cesse d'enregistrer, PIAno garde vos dernières modifications dans la
  page, le signale et propose une copie à télécharger. Une évaluation ouverte
  dans deux onglets reste la même dans les deux.
- **Le texte saisi n'est jamais interprété comme du balisage.** L'interface
  écrit des nœuds de texte, le rapport échappe chaque valeur et s'imprime à partir
  d'un cadre qui ne peut pas exécuter de script. Du texte collé, seuls les mots,
  les listes et le gras sont gardés.
- **Les fichiers importés sont reconstruits.** Ils sont copiés champ par champ,
  avec des limites de taille et d'imbrication, et les clés comme `__proto__`
  sont refusées. Un logo est redessiné en petite image PNG.
- **Une évaluation décrit des renseignements personnels, elle ne devrait pas en
  contenir.** Inscrivez des types de renseignements dans l'inventaire, pas des
  dossiers réels.

La façon de signaler une vulnérabilité est décrite dans [SECURITY.md](SECURITY.md).

## Accessibilité et navigateurs

Chaque commande a un nom accessible dans les deux langues, les onglets se
parcourent avec les flèches, la langue de la page suit celle de l'interface pour
que les lecteurs d'écran changent de voix, et les thèmes clair et sombre gardent
un contraste supérieur à 4,5 pour 1. Chaque test de navigateur passe dans
Chromium, Firefox et WebKit, le moteur de Safari. Safari lui-même n'a pas été
essayé.

## Limites

- Une personne à un écran. Aucun partage en direct entre appareils.
- Les évaluations enregistrées restent dans le stockage d'un seul navigateur.
  Sauvegardez ce qui compte.
- Le fichier Word est une copie. Les changements faits dans Word ne reviennent pas
  dans l'évaluation, et le texte qui doit faire partie de la version approuvée se
  saisit dans PIAno.
- Les fichiers Word et Excel sont testés dans Microsoft Word et Excel. Les autres
  logiciels n'ont pas été essayés.
- Les heures sont celles de l'appareil et les approbations portent les noms
  saisis. PIAno ne signe rien.
- Les cadres posent les questions et PIAno consigne les réponses. Il ne décide
  pas si le projet est conforme.
- Ce n'est pas un avis juridique. Les cadres reformulent le droit en vigueur en
  novembre 2026.

## Questions fréquentes

**Faut-il Internet?** Non. Ouvrez le fichier sur un portable sans réseau et tout
fonctionne.

**Où sont mes données?** Dans le stockage local du navigateur de l'appareil
utilisé, et dans les fichiers que vous téléchargez. Rien n'est envoyé.

**Quel cadre me faut-il?** Le tri préliminaire le détermine. Une entreprise au
Québec qui lance un nouveau système a besoin du premier cadre Loi 25, et du
second dès qu'un fournisseur ou un destinataire est à l'extérieur du Québec, ce
qui inclut la plupart des services infonuagiques. Gardez tous les cadres dans
l'évaluation et laissez le tri écarter ceux qui ne s'appliquent pas : le rapport
montre alors qu'ils ont été considérés.

**Puis-je modifier une évaluation approuvée?** Oui. Elle s'affiche comme
Modifiée depuis la version N, le rapport l'indique, et une nouvelle approbation
crée la version N+1, chaînée à la précédente. Les versions antérieures restent
dans l'historique.

**Quelqu'un qui n'a pas PIAno peut-il modifier le rapport?** Oui. Envoyez-lui le
fichier Word. L'évaluation et son approbation restent chez vous.

**Comment réutiliser une évaluation pour un projet semblable?** Dupliquez-la à
l'accueil. La copie garde les réponses, l'inventaire, les risques et la mise en
page, et commence comme une ébauche sans décision ni approbation.

## Développement

```
node build.mjs            # construit piano.html à partir de src/, frameworks/ et library/
node build.mjs --check    # échoue si piano.html n'est pas à jour
node --test "test/*.test.mjs"
node test/e2e.mjs         # un navigateur sans interface parcourt tous les flux dans les deux langues
```

Aucune dépendance. Les tests unitaires et de construction demandent Node 20 ou
plus récent. Le parcours dans le navigateur demande `playwright-core` et un
navigateur; indiquez son dossier dans `PIANO_PLAYWRIGHT` au besoin, et choisissez
`chromium`, `firefox` ou `webkit` avec `PIANO_BROWSER`.

## Contribuer, sécurité et licence

Les contributions sont les bienvenues, y compris les corrections du français et
les nouveaux cadres : voir [CONTRIBUTING.md](CONTRIBUTING.md). Signalez les
vulnérabilités en privé comme l'explique [SECURITY.md](SECURITY.md). PIAno est
publié sous licence MIT : voir [LICENSE](LICENSE).
