// Niveaux de qualité : 0 = faible, 1 = moyen, 2 = élevé. « Élevé » met tout à fond.
// Graphismes et physique se règlent séparément ; QUAL est lu en direct par les autres modules.
export const QUAL={gravats:280,eclats:1.3,solveur:6,cheveux:3};
export const NIVEAUX=['Faible','Moyen','Élevé'];
export const GRAPH=[
 {px:1,   pmin:.75,ombre:512, basse:1,plafond:190,resolution:.32,surface:5, grain:0,aniso:2,taille:1024},
 {px:1.5, pmin:1,  ombre:1024,basse:0,plafond:350,resolution:.42,surface:9, grain:1,aniso:4,taille:2048},
 {px:3,   pmin:1.5,ombre:2048,basse:0,plafond:560,resolution:.62,surface:16,grain:1,aniso:16,taille:2048}];
export const PHYS=[
 {gravats:90, eclats:.40,solveur:2,cheveux:0},
 {gravats:170,eclats:.80,solveur:4,cheveux:2},
 {gravats:280,eclats:1.3,solveur:6,cheveux:3}];
export const TEXTE=[
 ['Image allégée : résolution, ombres et poussière réduites, sans le grain fin de la peau et du tissu.','Bon équilibre : grain fin, ombres nettes, poussière un peu allégée.','Tout à fond : pleine résolution de l\'écran, ombres fines, poussière dense, tous les détails.'],
 ['Moins de gravats et de débris, cheveux animés simplement.','Gravats et débris un peu réduits, cheveux simulés.','Tout à fond : plus de gravats, plus de débris, chocs plus précis, cheveux simulés avec soin.']];
