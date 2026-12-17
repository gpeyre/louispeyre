# Louis Peyré, artiste peintre (1923–2012)

Le site est prêt à être servi depuis ce dossier. Les pages HTML, les images, les polices et les scripts sont inclus. Ouvrir `index.html` suffit pour un premier aperçu. Pour tester la navigation dans les mêmes conditions que sur le Web, lancer depuis ce dossier

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Ouvrir ensuite [le site local](http://127.0.0.1:8000/). Le raccourci Ctrl+C arrête le serveur.

## Mettre en ligne avec GitHub Pages

Cette version reprend le dépôt [gpeyre/louispeyre](https://github.com/gpeyre/louispeyre) à partir du commit `26757b5`. Elle conserve le domaine `www.louispeyre.com` dans `CNAME`, les adresses des galeries et les chemins des images.

Dans une **nouvelle copie** du dépôt, sur la branche `gh-pages`, remplacer les fichiers du site par le contenu du présent dossier. Conserver le répertoire Git de la copie. Le fichier `index.html` et le fichier caché `.nojekyll` doivent être à la racine, au même niveau que `CNAME`. Les fichiers publiés sont déjà générés.

Vérifier dans **Settings → Pages** que la source choisie est **Deploy from a branch**, branche **gh-pages**, dossier **/(root)**. Voir les indications de GitHub sur [la source de publication](https://docs.github.com/fr/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) et [la publication de fichiers statiques sans Jekyll](https://docs.github.com/fr/pages/getting-started-with-github-pages/creating-a-github-pages-site#static-site-generators).

## Contenu et choix éditoriaux

- La collection comprend 147 tableaux répartis en 11 thèmes, 21 gravures et 8 sculptures ou poteries. Le tableau 433 et les pièces s1 à s8 portent leur référence faute de titre dans le catalogue.
- Les rapprochements proposés dans « La palette de Louis Peyré » et « Peindre et graver », leurs commentaires et les descriptions accessibles sont des ajouts éditoriaux. Les textes de la biographie et des expositions sont repris du site d’origine, avec leur mention de licence CC BY 4.0. Cette mention concerne le texte de la page.
- Les photographies des tableaux sont de Guillaume Bernard. Les images du site d’origine sont conservées sans réencodage. Le logotype est un dessin vectoriel inspiré de la signature visible sur *Les gorges de l’Orb*.
- L’album indépendant de Louise Bonfils conserve ses 250 images et ses adresses historiques, dont `louise/target203.html` pour `203bis.jpg`. Chaque image dispose d’un texte alternatif. Une recherche dans cet album limite également la navigation entre les images et dans la visionneuse aux résultats trouvés.
- Les fichiers anciens et hors catalogue restent à leurs adresses historiques dans `img/`, `tableaux/` et `matlab/`. Les sources des notices et les textes Markdown utiles restent à la racine et dans `_data/`.
- La recherche et les favoris fonctionnent dans le navigateur. Les favoris sont propres à ce navigateur et à cette adresse du site. Il n’y a ni inscription ni service de mesure d’audience. Les anciennes bibliothèques jQuery et Bootstrap ont été retirées.

## Visite

Les six touches de couleur de l’accueil donnent directement accès aux six toiles du diaporama. Les flèches du clavier et un glissement du doigt changent également de toile. Dans les galeries, chaque rangée s’adapte aux proportions des œuvres, sans recadrage des images ni changement de l’ordre des notices. La molette et le geste de pincement permettent de zoomer sur un détail.

Dans la visionneuse, les flèches gauche et droite changent d’œuvre. Les touches + et − règlent le zoom. Une fois l’image agrandie, les quatre flèches déplacent la vue. La touche 0 rétablit le cadrage initial, les touches Page précédente et Page suivante changent d’œuvre et Échap ferme la visionneuse.

## Maintenance facultative

Les changements de style se font dans `assets/style.css`, les interactions dans `assets/site.js`. Les polices Libre Caslon Display et DM Sans et leurs licences sont dans `assets/fonts/`. Les masques graphiques sont intégrés dans `assets/gestes.css` et `assets/lisiere.css`.

Pour mettre à jour le contenu, modifier les notices YAML dans `_data/`, les textes dans `index.md`, `apropos.md` et `contact.md`, ou les descriptions dans `atelier/descriptions.json` et `atelier/louise-alt.json`. Les huit rapprochements entre tableaux et gravures se trouvent dans `atelier/motifs.json`. Le script `atelier/construire.py` utilise les rubriques du Markdown d’origine. Conserver leurs titres et leur ordre. Le diaporama et les groupes de couleurs sont définis par leurs identifiants dans ce script. Les images et les vignettes d’une nouvelle œuvre doivent porter son identifiant suivi de `.jpg`.

Pour régénérer les pages après une modification de contenu, utiliser Python 3.10 ou plus récent avec Pillow et PyYAML. Depuis la racine du site, dans un environnement Python de son choix

```sh
python3 -m pip install Pillow PyYAML
python3 atelier/construire.py
```

Contrôler le résultat localement, puis versionner les pages régénérées avec les sources modifiées. Le script régénère également `assets/catalogue.js`, le plan de site et le flux RSS. Aucun traitement Python n’est requis sur GitHub.
