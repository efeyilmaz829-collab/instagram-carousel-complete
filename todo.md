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
- [ ] Tester l'endpoint webhook
- [ ] Tester la génération complète d'un carrousel
- [ ] Tester l'upload S3
