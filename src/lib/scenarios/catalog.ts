import type { CategoryId, Lesson } from "./types";

/**
 * Catalogue léger des leçons : métadonnées uniquement (numéro, titre,
 * catégorie, objectif), sans le code des simulations.
 *
 * Les composants client (barre latérale, en-tête, liste des leçons,
 * carrousel, reprise) importent ce module pour éviter d'embarquer les 64
 * simulations dans le bundle de toutes les pages. La cohérence avec
 * `SCENARIOS` est vérifiée au chargement de `./index`.
 */
export const CATALOG: readonly Lesson[] = [
  {
    lesson: 1,
    id: "comprendre-une-variable",
    title: "Comprendre une variable",
    category: "variables",
    objective: "Une variable est une case mémoire repérée par un nom. Elle est d'abord déclarée (sans valeur), puis initialisée : on lui donne une valeur de départ qu'on peut ensuite lire ou modifier.",
  },
  {
    lesson: 2,
    id: "initialiser-une-variable",
    title: "Initialiser une variable",
    category: "variables",
    objective: "Initialiser, c'est donner une valeur de départ à une variable. Une variable non initialisée contient une valeur indéfinie qui pourrait faire échouer les calculs : on l'initialise toujours au début du programme.",
  },
  {
    lesson: 3,
    id: "affecter-une-valeur",
    title: "Affecter une valeur",
    category: "variables",
    objective: "L'affectation (← ou =) évalue l'expression de droite puis remplace le contenu de la variable de gauche. L'ancienne valeur est perdue : la variable contient toujours une seule valeur à la fois.",
  },
  {
    lesson: 4,
    id: "permuter-des-variables",
    title: "Permuter des variables",
    category: "variables",
    objective: "Échanger les valeurs de deux variables fait perdre la première dès qu'on la réécrit : on la copie donc d'abord dans une variable temporaire. Le même principe s'étend à une rotation de trois variables, où chaque variable reçoit la valeur de la suivante.",
  },
  {
    lesson: 5,
    id: "casting",
    title: "Convertir un type (casting)",
    category: "variables",
    objective: "Un casting convertit une valeur d'un type vers un autre. Le passage d'un entier à un réel (élargissement) conserve toujours la valeur ; le passage d'un réel à un entier (réduction) supprime la partie décimale : c'est une troncature, pas un arrondi.",
  },
  {
    lesson: 6,
    id: "evaluer-une-expression",
    title: "Évaluer une expression",
    category: "variables",
    objective: "Évaluer une expression, c'est calculer sa valeur en suivant les priorités opératoires (* avant +). Chaque opérande est lu dans sa variable, l'opération intermédiaire est calculée, puis le résultat final est affecté à une variable.",
  },
  {
    lesson: 7,
    id: "structure-if",
    title: "Tester une condition avec si",
    category: "conditions",
    objective: "Une condition est un test qui vaut vrai ou faux. La structure si exécute son bloc d'instructions uniquement quand le test est vrai ; sinon, le bloc est ignoré et le programme continue.",
  },
  {
    lesson: 8,
    id: "structure-if-else",
    title: "Choisir entre si et sinon",
    category: "conditions",
    objective: "Avec si...sinon, les deux blocs existent : le programme exécute le premier si la condition est vraie, et le second si elle est fausse. Un seul des deux blocs s'exécute toujours.",
  },
  {
    lesson: 9,
    id: "structure-else-if",
    title: "Enchaîner les conditions avec else if",
    category: "conditions",
    objective: "Quand plusieurs cas sont possibles, on enchaîne les tests avec else if : les conditions sont testées dans l'ordre et le premier test vrai est exécuté. Les suivants ne sont même pas évalués.",
  },
  {
    lesson: 10,
    id: "et-logique",
    title: "Combiner avec l'opérateur ET",
    category: "logique",
    objective: "L'opérateur ET (noté ∧) vaut vrai uniquement si tous ses opérandes sont vrais. Il se lit de gauche à droite et s'arrête dès qu'un opérande rend l'expression fausse : c'est le court-circuit.",
  },
  {
    lesson: 11,
    id: "ou-logique",
    title: "Combiner avec l'opérateur OU",
    category: "logique",
    objective: "L'opérateur OU (noté ∨) vaut faux uniquement si tous ses opérandes sont faux. Il se lit de gauche à droite et s'arrête dès qu'un opérande rend l'expression vraie : c'est le court-circuit.",
  },
  {
    lesson: 12,
    id: "negation-logique",
    title: "Inverser une valeur avec la négation",
    category: "logique",
    objective: "La négation (NON, noté ¬) inverse une valeur booléenne : elle transforme vrai en faux et faux en vrai. C'est le seul opérateur logique qui ne dépend que d'un seul opérande.",
  },
  {
    lesson: 13,
    id: "expression-composee",
    title: "Combiner ET, OU et NON dans une expression",
    category: "logique",
    objective: "Une expression composée réunit plusieurs opérateurs dans la même expression : « NON a ET (b OU c) » fait cohabiter la négation, ET et OU. On calcule d'abord ce qui est entre parenthèses, la négation NON s'applique avant ET, et les 8 combinaisons possibles de a, b et c sont simulées pour vérifier tous les cas.",
  },
  {
    lesson: 14,
    id: "boucle-pour",
    title: "Répéter avec une boucle pour",
    category: "boucles",
    objective: "La boucle pour répète un bloc un nombre fixe de fois : le compteur i prend chaque valeur de 0 à n-1, le corps s'exécute à chaque tour, puis i avance de 1 automatiquement.",
  },
  {
    lesson: 15,
    id: "boucle-tant-que",
    title: "Répéter avec une boucle tant que",
    category: "boucles",
    objective: "La boucle tant que teste sa condition avant chaque tour : tant qu'elle est vraie, le corps s'exécute. Ici on additionne les entiers de 1 à n dans la variable somme.",
  },
  {
    lesson: 16,
    id: "boucle-faire-tant-que",
    title: "Répéter avec faire...tant que",
    category: "boucles",
    objective: "Avec faire...tant que, le corps s'exécute toujours au moins une fois, puis la condition décide de continuer. Même si la condition est fausse dès le départ, le corps a déjà tourné une fois.",
  },
  {
    lesson: 17,
    id: "definition-procedure",
    title: "Définir une procédure",
    category: "procedures",
    objective: "Une procédure est un bloc d'instructions nommé qu'on déclare une fois et qu'on réutilise par la suite. Elle effectue une action — ici afficher le double de n — mais ne renvoie aucune valeur.",
  },
  {
    lesson: 18,
    id: "procedure-parametres",
    title: "Paramétrer une procédure",
    category: "procedures",
    objective: "Les paramètres généralisent une procédure : afficherSomme(a, b) reçoit deux valeurs à chaque appel, les utilise dans son corps, puis les oublie — elles sont locales à l'exécution.",
  },
  {
    lesson: 19,
    id: "appel-procedure",
    title: "Appeler une procédure plusieurs fois",
    category: "procedures",
    objective: "Une procédure déclarée une fois s'appelle autant de fois que nécessaire : chaque appel réutilise le même corps avec de nouvelles valeurs, puis le programme reprend à l'endroit de l'appel.",
  },
  {
    lesson: 20,
    id: "definition-fonction",
    title: "Définir une fonction",
    category: "fonctions",
    objective: "Une fonction est un bloc nommé qui calcule et renvoie une valeur : sa déclaration précise le type de retour, et l'instruction retourner transmet le résultat à l'appelant.",
  },
  {
    lesson: 21,
    id: "appel-fonction",
    title: "Appeler une fonction et utiliser son résultat",
    category: "fonctions",
    objective: "À l'appel, la fonction s'exécute puis renvoie sa valeur : on la stocke dans une variable et on peut l'afficher ou la réutiliser dans la suite du programme.",
  },
  {
    lesson: 22,
    id: "procedure-vs-fonction",
    title: "Différencier procédure et fonction",
    category: "fonctions",
    objective: "Même calcul, deux rôles : la procédure afficherDouble(n) produit un affichage sans rien renvoyer, tandis que carre(n) renvoie une valeur stockée dans resultat. On exécute les deux pour comparer.",
  },
  {
    lesson: 23,
    id: "appel-recursif",
    title: "Comprendre l'appel récursif",
    category: "recursivite",
    objective: "Une fonction récursive s'appelle elle-même : factoriel(n) calcule n × factoriel(n - 1) en attendant son résultat, jusqu'au cas de base factoriel(1) = 1, puis les multiplications remontent une par une.",
  },
  {
    lesson: 24,
    id: "pile-appels",
    title: "Dérouler la pile d'appels",
    category: "recursivite",
    objective: "Chaque appel récursif s'empile en attendant le suivant : somme(n) attend somme(n - 1) jusqu'au cas de base. Les résultats se déplient ensuite un par un pour construire le total.",
  },
  {
    lesson: 25,
    id: "cas-de-base",
    title: "Poser un cas de base",
    category: "recursivite",
    objective: "Le cas de base arrête la récursion : si n <= 1, factoriel retourne 1 sans aucun nouvel appel. Sans lui, factoriel(n - 1) s'appellerait sans fin et la pile déborderait.",
  },
  {
    lesson: 26,
    id: "comprendre-un-pointeur",
    title: "Comprendre un pointeur",
    category: "pointeurs",
    objective: "Un pointeur est une variable qui contient l'ADRESSE d'une autre variable. Ici p ← &x range l'adresse 1000 de x, et *p permet de lire la valeur stockée à cette adresse.",
  },
  {
    lesson: 27,
    id: "modifier-via-un-pointeur",
    title: "Modifier une valeur via un pointeur",
    category: "pointeurs",
    objective: "Écrire dans *p revient à écrire à l'adresse du pointeur : si p pointe vers x, l'affectation *p ← v modifie x sans jamais écrire son nom.",
  },
  {
    lesson: 28,
    id: "echange-par-pointeur",
    title: "Échanger deux valeurs par pointeurs",
    category: "pointeurs",
    objective: "Passage par référence : la procédure échanger(pa, pb) reçoit les ADRESSES de a et b, lit et écrit à travers ces pointeurs — les variables du programme appelant sont modifiées.",
  },
  {
    lesson: 29,
    id: "parcourir-un-tableau",
    title: "Parcourir un tableau",
    category: "tableaux",
    objective: "Un tableau stocke plusieurs valeurs sous un même nom. Chaque case est repérée par un indice partant de 0. Un compteur i avance case après case jusqu'à atteindre la longueur du tableau.",
  },
  {
    lesson: 30,
    id: "calculer-une-somme",
    title: "Calculer une somme",
    category: "tableaux",
    objective: "Additionner tous les éléments d'un tableau : on garde un accumulateur (somme) initialisé à 0, puis on lui ajoute chaque valeur rencontrée au fil du parcours.",
  },
  {
    lesson: 31,
    id: "inserer-dans-un-tableau",
    title: "Insérer un élément dans un tableau",
    category: "tableaux",
    objective: "Insérer une valeur à une position donnée, c'est d'abord décaler vers la droite tous les éléments à partir de cette position, puis écrire la nouvelle valeur. Le tableau grandit d'une case.",
  },
  {
    lesson: 32,
    id: "supprimer-dans-un-tableau",
    title: "Supprimer un élément d'un tableau",
    category: "tableaux",
    objective: "Supprimer une valeur à une position donnée, c'est décaler vers la gauche tous les éléments qui la suivent, puis retirer la dernière case. Le tableau perd une case.",
  },
  {
    lesson: 33,
    id: "trier-un-tableau",
    title: "Trier un tableau",
    category: "tableaux",
    objective: "Remettre les cases d'un tableau dans l'ordre : le tri à bulles compare deux voisins et les échange s'ils sont dans le mauvais sens. Après chaque passage, la plus grande valeur de la zone non triée trouve sa place en fin de tableau.",
  },
  {
    lesson: 34,
    id: "recherche-sequentielle-tableau",
    title: "Recherche séquentielle dans un tableau",
    category: "tableaux",
    objective: "Pour savoir si une valeur est présente dans un tableau, on examine ses cases une par une, de la case 0 à la dernière. Le tableau n'a pas besoin d'être trié : on s'arrête dès que la valeur est trouvée.",
  },
  {
    lesson: 35,
    id: "recherche-dichotomique-tableau",
    title: "Recherche dichotomique dans un tableau",
    category: "tableaux",
    objective: "Dans un tableau trié, on peut éliminer la moitié des candidats à chaque étape : la recherche dichotomique compare la valeur cherchée à la case du milieu puis ne garde que la moitié utile. Elle est très rapide (O(log n)).",
  },
  {
    lesson: 36,
    id: "parcourir-une-matrice",
    title: "Parcourir une matrice",
    category: "matrices",
    objective: "Une matrice est un tableau à deux dimensions. Chaque cellule est repérée par deux indices : la ligne i et la colonne j. On parcourt les cellules avec deux boucles imbriquées, dans un ordre choisi.",
  },
  {
    lesson: 37,
    id: "trier-les-lignes-dune-matrice",
    title: "Trier chaque ligne d'une matrice",
    category: "matrices",
    objective: "Chaque ligne est triée indépendamment avec un tri à bulles : les comparaisons et les échanges n'ont lieu qu'entre deux cases voisines d'une même ligne. Les autres lignes ne bougent pas.",
  },
  {
    lesson: 38,
    id: "inserer-dans-une-matrice",
    title: "Insérer une valeur dans une matrice",
    category: "matrices",
    objective: "On raisonne « à plat » : la matrice est une suite de cases remplies ligne par ligne. Insérer une valeur, c'est décaler vers la droite toutes les cases à partir de la position, puis écrire la nouvelle valeur. La matrice grandit d'une case.",
  },
  {
    lesson: 39,
    id: "supprimer-dans-une-matrice",
    title: "Supprimer une valeur d'une matrice",
    category: "matrices",
    objective: "Toujours en vision à plat : on décale vers la gauche toutes les cases qui suivent la position, puis la matrice perd une case. Les lignes sont recalculées à la fin.",
  },
  {
    lesson: 40,
    id: "somme-deux-matrices",
    title: "Additionner deux matrices",
    category: "matrices",
    objective: "Deux matrices de même format s'additionnent case par case : C[i][j] ← A[i][j] + B[i][j]. Le résultat C a exactement les mêmes dimensions que A et B.",
  },
  {
    lesson: 41,
    id: "transpose-une-matrice",
    title: "Transposer une matrice",
    category: "matrices",
    objective: "Transposer, c'est échanger les lignes et les colonnes : T[j][i] ← A[i][j]. Si A mesure m lignes × n colonnes, sa transposée T mesure n lignes × m colonnes.",
  },
  {
    lesson: 42,
    id: "produit-deux-matrices",
    title: "Multiplier deux matrices",
    category: "matrices",
    objective: "Le produit C = A × B exige colonnes(A) = lignes(B). Chaque case C[i][j] est le produit scalaire de la ligne i de A par la colonne j de B : C[i][j] = Σ A[i][k] × B[k][j].",
  },
  {
    lesson: 43,
    id: "recherche-sequentielle-matrice",
    title: "Recherche séquentielle dans une matrice",
    category: "matrices",
    objective: "On examine les cellules une par une, ligne par ligne, comme s'il s'agissait d'un tableau à plat : chaque valeur est comparée à la cible jusqu'à la trouver ou atteindre la fin de la matrice. Aucun tri n'est nécessaire.",
  },
  {
    lesson: 44,
    id: "recherche-dichotomique-matrice",
    title: "Recherche dichotomique dans une matrice",
    category: "matrices",
    objective: "Chaque ligne de la matrice est triée en ordre croissant. On applique la dichotomie (gauche, milieu, droite) sur les colonnes de la ligne 1 ; si la valeur n'est pas dans cette ligne, on passe à la ligne suivante.",
  },
  {
    lesson: 45,
    id: "manipuler-une-chaine",
    title: "Manipuler une chaîne",
    category: "chaines",
    objective: "Une chaîne est une suite de caractères indexés à partir de 0. On peut en mesurer la longueur, la parcourir, comparer chaque caractère à une cible, concaténer du texte et inverser l'ordre des caractères.",
  },
  {
    lesson: 46,
    id: "concatener-deux-chaines",
    title: "Concaténer deux chaînes",
    category: "chaines",
    objective: "La concaténation réunit deux chaînes pour en former une nouvelle : on recopie les caractères de la première chaîne, puis on ajoute un à un ceux de la seconde. La longueur du résultat est la somme des deux longueurs.",
  },
  {
    lesson: 47,
    id: "declarer-un-enregistrement",
    title: "Déclarer un enregistrement",
    category: "enregistrements",
    objective: "Un enregistrement regroupe sous un même nom plusieurs champs de types différents. On déclare un type, on crée une instance, puis on affecte chaque champ un par un.",
  },
  {
    lesson: 48,
    id: "lire-modifier-un-champ",
    title: "Lire et modifier un champ",
    category: "enregistrements",
    objective: "Les champs se lisent et se modifient avec l'opérateur « . » : on lit e.nom, e.age et e.moyenne, puis on remplace l'ancienne moyenne par une nouvelle valeur.",
  },
  {
    lesson: 49,
    id: "tableau-denregistrements",
    title: "Parcourir un tableau d'enregistrements",
    category: "enregistrements",
    objective: "Un tableau d'enregistrements stocke plusieurs fiches de même type. On l'initialise fiche par fiche, on le parcourt pour afficher chaque nom et moyenne, puis on calcule la moyenne de la classe.",
  },
  {
    lesson: 50,
    id: "parcourir-une-liste-chainee",
    title: "Parcourir une liste chaînée",
    category: "listes",
    objective: "Une liste chaînée relie des nœuds par des pointeurs. On part de la tête, on compare la valeur du nœud courant à la cible, puis on suit le pointeur suivant jusqu'à trouver la valeur ou atteindre ∅ (fin de liste).",
  },
  {
    lesson: 51,
    id: "inserer-dans-une-liste-chainee",
    title: "Insérer dans une liste chaînée",
    category: "listes",
    objective: "Insérer un nouveau nœud en position k : on avance jusqu'au prédécesseur, on crée le nœud dans un emplacement libre, puis on recoud les pointeurs (nouveau.suivant ← courant et précédent.suivant ← nouveau).",
  },
  {
    lesson: 52,
    id: "parcourir-une-liste-doublement-chainee",
    title: "Parcourir une liste doublement chaînée",
    category: "listes",
    objective: "Chaque nœud d'une liste doublement chaînée possède deux pointeurs : « suivant » pour avancer, « précédent » pour revenir. On parcourt la liste dans le sens direct jusqu'à ∅, puis on remonte dans le sens indirect jusqu'à la tête.",
  },
  {
    lesson: 53,
    id: "supprimer-dans-une-liste-doublement-chainee",
    title: "Supprimer dans une liste doublement chaînée",
    category: "listes",
    objective: "Supprimer un nœud = le détacher en mettant à jour les deux pointeurs de ses voisins : suivant du prédécesseur, précédent du successeur. La tête change si le nœud supprimé est le premier.",
  },
  {
    lesson: 54,
    id: "empiler-et-depiler",
    title: "Empiler et dépiler une pile",
    category: "piles",
    objective: "Empiler des valeurs dans une pile puis les dépiler : la dernière valeur empilée sort la première (LIFO).",
  },
  {
    lesson: 55,
    id: "enfiler-et-defiler",
    title: "Enfiler et défiler une file",
    category: "piles",
    objective: "Enfiler des valeurs dans une file puis les défiler : la première valeur enfilée sort la première (FIFO).",
  },
  {
    lesson: 56,
    id: "inverser-une-chaine-avec-une-pile",
    title: "Inverser une chaîne avec une pile",
    category: "piles",
    objective: "Utiliser une pile pour inverser une chaîne : les caractères empilés ressortent dans l'ordre inverse (LIFO).",
  },
  {
    lesson: 57,
    id: "parcourir-un-arbre-binaire",
    title: "Parcourir un arbre binaire",
    category: "arbres",
    objective: "Parcourir un arbre binaire en ordre infixe (gauche, nœud, droite) : les valeurs sortent triées pour un arbre binaire de recherche.",
  },
  {
    lesson: 58,
    id: "chercher-dans-un-arbre-binaire",
    title: "Rechercher dans un arbre binaire",
    category: "arbres",
    objective: "Rechercher une valeur dans un arbre binaire de recherche : à chaque nœud, comparer puis descendre à gauche ou à droite jusqu'à trouver la valeur ou atteindre ∅.",
  },
  {
    lesson: 59,
    id: "inserer-dans-un-arbre-binaire",
    title: "Insérer dans un arbre binaire",
    category: "arbres",
    objective: "Insérer des valeurs une à la fois dans un arbre binaire de recherche : descendre en comparant jusqu'à la bonne place, sans créer de doublon.",
  },
  {
    lesson: 60,
    id: "tri-a-bulles",
    title: "Trier avec le tri à bulles",
    category: "tri",
    objective: "Le tri à bulles compare chaque paire de voisins et les échange s'ils sont dans le mauvais sens. Après chaque passage, le plus grand élément de la zone non triée « remonte » en fin de tableau.",
  },
  {
    lesson: 61,
    id: "tri-par-selection",
    title: "Trier par sélection",
    category: "tri",
    objective: "Le tri par sélection parcourt la partie non triée pour trouver le plus petit élément, puis le place à la bonne position. Chaque passe fixe exactement une valeur définitivement.",
  },
  {
    lesson: 62,
    id: "tri-par-insertion",
    title: "Trier par insertion",
    category: "tri",
    objective: "Le tri par insertion construit progressivement une partie triée à gauche. À chaque passe, il prend l'élément suivant et le glisse à la bonne place en décalant les valeurs plus grandes.",
  },
  {
    lesson: 63,
    id: "recherche-sequentielle",
    title: "Recherche séquentielle",
    category: "recherche",
    objective: "La recherche séquentielle examine les cases une par une, de gauche à droite, jusqu'à trouver la valeur demandée ou atteindre la fin du tableau. Elle ne nécessite pas que le tableau soit trié.",
  },
  {
    lesson: 64,
    id: "recherche-dichotomique",
    title: "Utiliser la recherche dichotomique",
    category: "recherche",
    objective: "La recherche dichotomique fonctionne uniquement sur un tableau trié : à chaque étape, elle compare la valeur cherchée au milieu et élimine la moitié des candidats. Elle est très rapide (O(log n)).",
  },
  {
    lesson: 65,
    id: "representer-un-graphe",
    title: "Représenter un graphe",
    category: "graphes",
    objective: "Représenter un graphe non orienté de deux façons équivalentes : la matrice d'adjacence (grille n×n avec un 1 quand une arête relie deux nœuds) et les listes d'adjacence (chaque nœud liste ses voisins).",
  },
  {
    lesson: 66,
    id: "parcourir-en-largeur",
    title: "Parcourir un graphe en largeur",
    category: "graphes",
    objective: "Explorer un graphe en largeur (BFS) depuis le nœud 0 : on défile un nœud, on le marque visité, puis on enfile tous ses voisins non visités. Les nœuds sont ainsi visités niveau par niveau.",
  },
  {
    lesson: 67,
    id: "parcourir-en-profondeur",
    title: "Parcourir un graphe en profondeur",
    category: "graphes",
    objective: "Explorer un graphe en profondeur (DFS) depuis le nœud 0 : on entre dans un nœud, on le marque visité, puis on descend aussitôt dans le premier voisin encore inexploré. Quand un nœud n'a plus de voisin libre, on remonte : c'est la pile d'appels qui se dépile.",
  },
  {
    lesson: 68,
    id: "plus-court-chemin",
    title: "Trouver le plus court chemin",
    category: "graphes",
    objective: "Trouver le plus court chemin du nœud 0 au nœud n-1 avec Dijkstra : on choisit toujours le sommet non traité le plus proche, puis on compare chaque arête sortante — si passer par lui raccourcit la distance d'un voisin, on met à jour sa distance et son prédécesseur.",
  },
  {
    lesson: 69,
    id: "tri-fusion",
    title: "Trier avec le tri fusion",
    category: "diviser",
    objective: "Le tri fusion découpe le tableau en deux moitiés, trie chacune séparément, puis fusionne les deux moitiés triées en parcourant les deux à la fois et en rangeant la plus petite valeur dans un tampon. Le tampon est ensuite recopié dans le tableau.",
  },
  {
    lesson: 70,
    id: "tri-rapide",
    title: "Trier avec le tri rapide",
    category: "diviser",
    objective: "Le tri rapide choisit un pivot (ici la dernière valeur), déplace toutes les valeurs plus petites ou égales à sa gauche puis place le pivot à sa place définitive. Il recommence de la même façon sur chaque partie restante.",
  },
  {
    lesson: 71,
    id: "exponentiation-rapide",
    title: "Calculer une puissance rapidement",
    category: "diviser",
    objective: "Multiplier la base par elle-même autant de fois que l'exposant coûte cher. En divisant l'exposant par deux à chaque étape, on ne fait que log2(exposant) multiplications : si l'exposant est impair, on multiplie d'abord le résultat par la base.",
  },
];

/** Nombre total de leçons. */
export const TOTAL_LESSONS: number = CATALOG.length;

/** Liste complète des leçons, triée par numéro. */
export function lessons(): Lesson[] {
  return CATALOG.slice();
}

/** Leçon par identifiant (undefined si inconnue). */
export function lessonById(id: string): Lesson | undefined {
  return CATALOG.find((l) => l.id === id);
}

/** Leçons d'une catégorie, triées par numéro. */
export function lessonsOfCategory(category: CategoryId): Lesson[] {
  return CATALOG.filter((l) => l.category === category);
}

/** Progression d'une catégorie : leçons terminées / leçons totales. */
export function categoryProgress(
  category: CategoryId,
  completed: Record<string, number>,
): { done: number; total: number } {
  const list = lessonsOfCategory(category);
  const done = list.filter((l) => (completed[l.id] ?? 0) >= 100).length;
  return { done, total: list.length };
}
