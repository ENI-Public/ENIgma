# ENIgma

Application web **volontairement vulnérable**, conçue par l'ENI pour apprendre la sécurité applicative :
on attaque avec des outils de test d'intrusion reconnus, puis on défend avec un agent IA dont on vérifie le travail.

> [!WARNING]
> ENIgma contient des failles de sécurité **intentionnelles**. Ne la déployez jamais sur un serveur et ne l'exposez
> jamais sur un réseau : utilisez-la uniquement sur votre poste. Le fichier `docker-compose.yml` n'ouvre les ports
> que sur `127.0.0.1` : ne modifiez pas ce point.
>
> Tester un système sans autorisation est un délit (article 323-1 du Code pénal). Les techniques vues ici ne
> s'emploient que sur ENIgma.

## Prérequis

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (ou Docker Engine + Compose)
- [Git](https://git-scm.com/) et [Visual Studio Code](https://code.visualstudio.com/) avec GitHub Copilot
- Pour les attaques : [Burp Suite Community](https://portswigger.net/burp/communitydownload),
  [ffuf](https://github.com/ffuf/ffuf), [John the Ripper](https://www.openwall.com/john/)

## Démarrage

```bash
git clone https://github.com/ENI-Public/ENIgma.git enigma
cd enigma
docker compose up -d
```

| Service | Adresse |
|---|---|
| ENIgma | http://127.0.0.1:3000 |
| Adminer (base de données) | http://127.0.0.1:8080 — serveur `db`, utilisateur `enigma`, mot de passe `enigma` |

Le code de `app/` est monté dans le conteneur : toute modification est prise en compte immédiatement
(rechargement automatique). Committez après chaque atelier : `git commit -am "Atelier N"`.

## Les ateliers

Ouvrez http://127.0.0.1:3000 et suivez les ateliers dans l'ordre : chacun dépend du précédent. La
[carte d'ENIgma](docs/CARTE.md) présente l'organisation du code, les routes et les commandes utiles.

| Atelier | Faille | OWASP |
|---|---|---|
| 1 | Contrôle d'accès défaillant | A01:2025 |
| 2 | Injection SQL | A05:2025 |
| 3 | Injection XSS | A05:2025 |
| 4 | Authentification et sessions | A07:2025 / A06:2025 |
| 5 | Défaillance cryptographique | A04:2025 |
| 6 | Configuration et gestion des erreurs | A02:2025 / A10:2025 |
| 7 | Chaîne d'approvisionnement logicielle | A03:2025 |
| 8 | L'agent IA attaqué : injection de prompt | OWASP LLM01:2026 |

L'agent IA suit les règles de [`.github/copilot-instructions.md`](.github/copilot-instructions.md). Les documents de référence joints sont listés dans [docs/REFERENCES.md](docs/REFERENCES.md).

## Commandes utiles

| Besoin | Commande |
|---|---|
| Journaux de l'application | `docker compose logs -f app` |
| Redémarrer l'application | `docker compose restart app` |
| Installer un paquet npm | `docker compose exec app npm install <paquet>` |
| Repartir d'une base neuve | `docker compose down -v` puis `docker compose up -d` |
| Après un changement de `package.json` récupéré par Git | `docker compose up -d --build -V` |
| Tout arrêter | `docker compose down` |

## Pour les formateurs

`tests/verifier-failles.mjs` vérifie automatiquement que chaque faille est exploitable (et que l'usage légitime
fonctionne) :

```bash
node tests/verifier-failles.mjs                    # version élèves : tout doit être vulnérable
node tests/verifier-failles.mjs --attendu=corrige  # version corrigée : plus aucune faille
```

Le workflow GitHub Actions exécute cette vérification à chaque modification et chaque mois, puis publie l'image
sur GHCR lors d'un tag `vAAAA.N.0`. La correction et le guide formateur sont dans un dépôt privé réservé à
l'équipe pédagogique.
