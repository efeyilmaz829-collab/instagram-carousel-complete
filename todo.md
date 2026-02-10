# Project TODO

## Backend - Webhook & Génération
- [x] Créer l'endpoint webhook `/api/trpc/carousel.generate` qui reçoit les appels de Make.com
- [x] Intégrer la recherche d'actualités business automatique via LLM
- [x] Adapter le script Python `generate_carousel_master.py` pour l'environnement serveur
- [x] Uploader les 8 images générées vers S3
- [x] Retourner les URLs des images à Make.com

## Base de données
- [x] Créer le schéma pour stocker l'historique des carrousels générés
- [x] Ajouter une table `carousels` avec tous les champs nécessaires

## Documentation
- [ ] Finaliser le guide complet avec les instructions Make.com
- [ ] Documenter les variables d'environnement nécessaires
- [ ] Ajouter les exemples de configuration Make.com

## Tests
- [x] Tester l'endpoint webhook
- [x] Tester la génération complète d'un carrousel
- [x] Tester l'upload S3

## Bugs à corriger
- [x] Corriger l'erreur "Cannot read properties of undefined (reading '0')" dans carouselRouter
- [x] Remplacer Python par Canvas pour la génération d'images
- [x] Tester le webhook en local (succès !)
- [ ] Tester le webhook avec Make.com
- [ ] Publier le projet pour URL permanente

## Ajustements visuels
- [x] Changer le fond uni OR vers un dégradé bleu foncé
- [x] Ajouter les mots-clés en couleur OR dans le texte (Shein, concurrence)
- [x] Ajouter l'indicateur de slide "1/8" en haut à droite
- [x] Ajouter une icône/emoji en bas à droite (📱)
- [x] Corriger le découpage de texte

## Intégration image de fond personnalisée
- [x] Copier l'image de fond dans le projet
- [x] Modifier carouselGeneratorCanvas.ts pour utiliser l'image comme fond
- [x] Analyser le script Python original pour comprendre le rendu exact
- [x] Analyser l'exemple de carrousel ZIP pour valider le style
- [x] Tester le rendu final avec l'image de fond
- [x] Améliorer la détection des mots-clés (gestion variantes)
- [x] Valider la coloration des mots-clés en OR (#D4AF37)

## Corrections demandées par l'utilisateur
- [x] Changer la couleur d'accentuation de OR (#D4AF37) vers ORANGE (#FF8C00)
- [x] Intégrer l'image CTA.jpeg comme slide 8 fixe (sans génération)
- [x] Améliorer le prompt LLM pour sélectionner les mots-clés les plus percutants
- [x] Tester le nouveau rendu avec les corrections

## Système de Learning Loop (amélioration continue)
- [x] Créer table `feedback` en base de données (carouselId, rating, comment, suggestions)
- [x] Créer table `prompt_history` pour tracker l'évolution du prompt LLM
- [x] Développer endpoint tRPC pour soumettre des feedbacks
- [x] Créer système d'analyse des feedbacks pour identifier les patterns d'amélioration
- [x] Implémenter logique d'ajustement automatique du prompt LLM basé sur les feedbacks
- [x] Créer interface web pour visualiser l'historique des carrousels
- [x] Ajouter formulaire de feedback pour chaque carrousel (note + commentaires)
- [x] Développer dashboard d'analytics pour suivre la progression qualitative
- [x] Tester le cycle complet : génération → feedback → amélioration → nouvelle génération

## Migration vers @napi-rs/canvas (production-ready)
- [x] Installer @napi-rs/canvas (compatible production)
- [x] Recréer le générateur avec @napi-rs/canvas
- [x] Tester la génération complète d'un carrousel
- [x] Vérifier que le rendu est identique à l'original
- [ ] Publier le projet sans erreurs de build

## Correction du rendu des slides (titre + sous-titre)
- [x] Séparer l'affichage du titre (MAJUSCULES, gros, blanc) et du sous-titre (minuscules, plus petit, gris)
- [x] Reproduire exactement la hiérarchie visuelle de l'ancien système
- [x] Tester et comparer avec les slides originales

## Correction finale du rendu avec police serif
- [x] Charger une police serif élégante (Playfair Display ou similaire)
- [x] Ajuster les tailles : titre 90px, sous-titre 50px
- [x] Repositionner le texte plus haut (y=500 au lieu de 450)
- [x] Tester et valider avec l'utilisateur

## Restauration de l'API Manus pour le bon rendu
- [x] Revenir au code utilisant generateImage() de Manus
- [x] Tester si l'API est de nouveau disponible
- [x] Générer un carrousel test et vérifier le rendu
- [ ] Si ça fonctionne, publier le projet

## Intégration du script Python original
- [x] Copier le script Python dans le projet
- [x] Adapter le script pour accepter les données du LLM (title, subtitle, keywords)
- [x] Créer un générateur Node.js qui appelle le script Python
- [x] Tester la génération complète
- [ ] Publier le projet

## Corrections finales du rendu Python
- [x] Augmenter la taille du titre (actuellement 70px → vérifier si besoin d'augmenter)
- [x] Augmenter la taille du sous-titre (actuellement 40px → vérifier si besoin d'augmenter)
- [x] Vérifier que la couleur OR est bien (212, 175, 55)
- [x] Déplacer la flèche en bas à droite (980, 1250) au lieu du centre
- [x] Utiliser la police Noto Sans au lieu de DejaVu
- [x] Copier le slide 8 (CTA) depuis les assets fournis
- [x] Tester et valider avec l'utilisateur

## Ajustements finaux demandés par l'utilisateur
- [x] Remplacer la slide 8 CTA par la nouvelle image avec photo (CTA.jpeg)
- [x] Vérifier que l'accentuation orange des mots-clés fonctionne bien
- [x] Tester la génération complète avec la nouvelle CTA
- [ ] Créer le checkpoint final

## Compatibilité Make.com
- [x] Créer l'endpoint /api/webhook/generate qui accepte GET et POST
- [x] Tester avec Make.com
- [ ] Documenter la nouvelle URL dans l'interface
