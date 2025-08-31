# Survival Arena

Un jeu de survie 3D en vue isométrique développé avec React, Three.js et React Three Fiber. Le joueur doit survivre à des vagues d'ennemis dans des arènes générées procéduralement.

## 🎮 Principe du jeu

Le joueur contrôle un cube bleu qui doit survivre à des vagues successives d'ennemis dans une arène parsemée d'obstacles. Chaque niveau devient progressivement plus difficile avec plus d'ennemis et des configurations de terrain différentes.

### Contrôles
- **ZQSD** : Déplacement du joueur
- **Clic gauche** : Tir dans la direction du curseur
- **P** : Pause
- **R** : Recommencer (après game over)

### Types d'ennemis
- **Basique** (rouge) : Ennemi standard, équilibré
- **Rapide** (jaune) : Vitesse élevée, peu de vie
- **Tank** (violet) : Lent mais très résistant

## 🚀 Installation et lancement

### Prérequis
- Node.js (v16+)
- pnpm ou npm

### Installation
```bash
# Cloner le projet
git clone [url-du-repo]
cd survival-arena

# Installer les dépendances
pnpm install
# ou
npm install
```

### Développement
```bash
# Lancer le serveur de développement
npm run dev
# ou
npm start

# Le jeu sera accessible sur http://localhost:3000
```

### Production
```bash
# Créer un build optimisé
npm run build

# Le build sera dans le dossier /build
```

## 🏗️ Architecture technique

### Génération de la grille

Le terrain est généré procéduralement à chaque niveau :
- **Grille de base** : Taille variable selon le niveau (10x10 à 20x20)
- **Tuiles** : Apparaissent avec une animation en cascade du coin supérieur gauche
- **Obstacles** : Placement aléatoire avec différentes hauteurs (1 à 3 unités)
- **Zone de spawn** : Le joueur apparaît dans une zone sûre sans obstacles

### Système de déplacement

Le joueur utilise le moteur physique Rapier pour un mouvement réaliste :
- **Vitesse** : 5 unités/seconde
- **Collision** : Détection automatique avec les bords et obstacles
- **Physique** : Corps rigide dynamique avec friction et amortissement

### Système de tir

- **Cadence** : 200ms entre chaque tir
- **Vitesse projectile** : 20 unités/seconde
- **Dégâts** : 34 points (3 tirs pour tuer un ennemi basique)
- **Trajectoire** : Ligne droite vers la position du curseur
- **Collision** : Destruction au contact des ennemis ou après 2 secondes

### Navigation des ennemis (NavMesh)

Le système utilise Recast Navigation pour le pathfinding :
1. **Génération du NavMesh** : Création automatique basée sur la grille et les obstacles
2. **Pathfinding** : Calcul du chemin optimal vers le joueur
3. **Fallback** : Si le pathfinding échoue, mouvement direct vers le joueur
4. **Mise à jour** : Recalcul du chemin toutes les 500ms
5. **Évitement** : Les ennemis contournent automatiquement les obstacles

### Système audio

L'AudioManager gère tous les effets sonores :
- **Sons de construction** : Tuiles et obstacles lors de la génération
- **Sons de combat** : Tirs, impacts, dégâts
- **Musique** : Ambiance de fond en boucle
- **Effets spéciaux** : Téléportation entre niveaux, game over
- **Optimisation** : Pool d'instances audio pour éviter les ralentissements

### Système de niveaux et vagues

#### Progression des niveaux
- **Niveau 1** : 10x10, 3 obstacles, 3 vagues
- **Niveau 2** : 12x12, 5 obstacles, 4 vagues
- **Niveau 3+** : Augmentation progressive de la difficulté

#### Système de vagues
Chaque niveau contient plusieurs vagues d'ennemis :
1. **Spawn progressif** : Les ennemis apparaissent avec un délai
2. **Composition variable** : Mix d'ennemis basiques, rapides et tanks
3. **Difficulté croissante** : Plus d'ennemis à chaque vague
4. **Transition** : Téléportation avec effet visuel entre les niveaux

### Effets visuels

- **Particules de débris** : Explosion de cubes colorés lors des impacts
- **Animation de téléportation** : Effet de spirale lors du changement de niveau
- **Trails de projectiles** : Traînée visuelle derrière les balles
- **Animation de spawn** : Les ennemis apparaissent avec un effet de scale
- **Feedback visuel** : Flash rouge lors des dégâts au joueur

## 🛠️ Technologies utilisées

- **React** : Framework UI
- **Three.js** : Moteur de rendu 3D
- **React Three Fiber** : Intégration React de Three.js
- **Rapier** : Moteur physique
- **Zustand** : Gestion d'état global
- **Recast Navigation** : Pathfinding et navigation mesh
- **React Spring** : Animations fluides
- **Leva** : Interface de debug (mode développeur)

## 🐛 Mode Debug

Accessible depuis le menu principal, permet de :
- Visualiser le NavMesh
- Ajuster les paramètres de génération
- Modifier la vitesse du jeu
- Afficher les statistiques de performance
- Tester différentes configurations

## 📝 Structure du projet

```
src/
├── components/         # Composants React/Three.js
│   ├── Player.tsx     # Logique du joueur
│   ├── Enemy.tsx      # IA et comportement des ennemis
│   ├── Terrain.tsx    # Génération du terrain
│   ├── WaveManager.tsx # Gestion des vagues
│   └── ...
├── store/             # État global (Zustand)
│   └── gameStore.ts   # Store principal du jeu
├── utils/             # Utilitaires
│   ├── enemyAI.ts     # Logique IA des ennemis
│   ├── levelConfig.ts # Configuration des niveaux
│   ├── navmeshServiceSimple.ts # Service de navigation
│   └── terrain.ts     # Génération procédurale
└── styles/            # Styles CSS
```

## 🎯 Fonctionnalités clés

- Génération procédurale de niveaux
- Pathfinding intelligent avec NavMesh
- Système de particules optimisé
- Sons spatialisés et musique dynamique
- Difficulté progressive
- Animations fluides avec React Spring
- Mode debug complet avec Leva
- Sauvegarde du score maximum (localStorage)

## 📦 Build et déploiement

Le projet utilise Create React App pour la configuration webpack. Le build de production :
- Minifie et optimise le code
- Bundle tous les assets
- Génère des sourcemaps
- Prêt pour déploiement sur n'importe quel serveur statique