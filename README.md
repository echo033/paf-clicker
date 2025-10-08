PAF Clicker
===========

Un petit jeu incrémental inspiré de Cookie Clicker.

Fichiers:
- index.html — page principale
- styles.css — styles
- script.js — logique du jeu

Comment jouer:
- Ouvre `index.html` dans ton navigateur.
- Clique sur le gros bouton "PAF!" ou appuie sur la barre d'espace pour gagner des PAFs.
- Achète des objets dans la boutique pour générer automatiquement des PAFs par seconde (PAF/s).
- Le jeu se sauvegarde automatiquement toutes les 10s et quand tu appuies sur "Sauver".

Notes pour l'amélioration:
- Ajouter des achievements et animations plus poussées.
- Ajouter un système de prestige (reset avec bonus).
- Ajouter sons et options de volume.

Licence: CC0 — utilise comme tu veux.

Serveur local (login Discord)
--------------------------------
Si tu veux utiliser le login Discord et les contrôles admin, suis ces étapes:

1. Crée une application Discord (https://discord.com/developers/applications) et dans OAuth2 -> Redirects ajoute `http://localhost:3000/callback`.
2. Copie `.env.sample` en `.env` et remplis `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_REDIRECT_URI`, `SESSION_SECRET`, `ADMIN_DISCORD_ID`.
3. Installe les dépendances et démarre le serveur:
	```powershell
	npm install
	npm start
	```
4. Ouvre `http://localhost:3000` et clique sur "Login avec Discord". Le navigateur doit te rediriger vers Discord, autoriser l'app, puis revenir au jeu.

Dépannage rapide:
- Si tu as une erreur de redirect, vérifie que le Redirect URI dans l'app Discord correspond exactement.
- Si `/api/me` renvoie `logged: false`, vérifie que le serveur tourne et que le cookie de session est présent.
- Pour des tests rapides, assure-toi d'avoir `ADMIN_DISCORD_ID` dans `.env` égal à ton identifiant Discord.

Attention: ce serveur est pour développement local uniquement. Ne le mets pas en production sans HTTPS et protections.
