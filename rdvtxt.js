/* Textes d'origine du site de rendez-vous (modifiables dans Réglages, Rendez-vous en ligne). Repris des sites du cabinet. */
window.RDV_TXT={
/* message « téléphonez-nous », en haut du site et au-dessus des dates */
plt:"Un horaire particulier ? Appelez-nous !",
pls:"Les créneaux proposés en ligne sont choisis automatiquement : ce ne sont pas toutes nos places libres. Pour un jour ou une heure précise, téléphonez directement au cabinet, comme avant. Nous nous adaptons à vous.",
plc:"Ces créneaux ne sont pas toutes nos places libres. Si aucun ne vous convient, téléphonez au cabinet : nous chercherons une autre solution avec vous.",
cva:"Ostéopathe D.O. de l’école d’ostéopathie de Genève (2002)\nMasseur-kinésithérapeute D.E. (1995)\nPraticien diplômé en médecine traditionnelle chinoise (I.T.T.S., 2021)\nÉtiopathe animalier (2006)\nPraticien certifié à la méthode C.O.R.P.S.",
cvq:"Ostéopathe D.O. de l’école d’ostéopathie de Genève (2002)\nMasseur-kinésithérapeute\nPraticien diplômé en médecine traditionnelle chinoise (I.T.T.S., 2021)\nÉtiopathe animalier (2006)\nPraticien certifié à la méthode C.O.R.P.S.",
cvp:"Ostéopathe D.O., diplômé de l’école d’ostéopathie de Genève, anciennement école d’étiopathie (2002)\nMasseur-kinésithérapeute D.E., diplômé de l’école de masso-kinésithérapie de Toulouse (1995)\nÉtiopathe animalier (2006)\nFormé en médecine traditionnelle chinoise (I.T.T.S., 2022)\nPraticien certifié à la méthode C.O.R.P.S.",
spa:"Ostéopathie pédiatrique, du nourrisson à l’enfant\nIntervenant à la maternité Boyé de Montauban de 2014 à 2026",
cvo:"Spécialisé en ostéopathie pédiatrique, du nourrisson à l’enfant : intervenant à la maternité Boyé de Montauban de 2014 à 2026\nOstéopathe D.O. de l’école d’ostéopathie de Genève, pratique exclusive depuis 2002\nMasseur-kinésithérapeute D.E.\nFormé en médecine traditionnelle chinoise (I.T.T.S., 2022)\nPraticien certifié à la méthode C.O.R.P.S.\nÉtiopathe animalier depuis 2006",
cvb:"Ostéopathe D.O. de l’école d’ostéopathie de Genève (2008)\nMasseur-kinésithérapeute\nAncien ostéopathe de l’équipe de France de rugby à 7\nTitulaire d’un D.U. en micronutrition",
cvr:"Ostéopathe humain\nÉtiopathe animalier\nPraticienne certifiée à la méthode C.O.R.P.S.",
chv:"Les chevaux sont vus à l’écurie, en tournée, le mardi et le jeudi. Pour un rendez-vous, envoyez un SMS avec votre nom, le lieu de l’écurie et le nombre de chevaux.",chvt:"06 99 81 06 00",
adr:"17 place du Centre Commercial, 82710 Bressols",
adr2:"19 place du Centre Commercial, 82710 Bressols",
reg:"Espèces ou chèque uniquement.\n*Carte bancaire non acceptée.*\nVous n’avez que votre carte ? Il y a un distributeur au Crédit Agricole, à 20 m à gauche du cabinet.",
cod:"Rééquilibration spécifique et structurée des désordres mécaniques du corps.\nEn levant les blocages mécaniques, la méthode vise à réguler le système neurovégétatif et, par lui, les grands troubles fonctionnels :\n• les troubles respiratoires et ORL : asthme, dyspnée, otite, rhinopharyngite, angine ;\n• les affections de la peau : eczéma, psoriasis.\n*En complément de votre suivi médical : ne changez pas votre traitement sans l’avis de votre médecin.*",
rmb:"Consultation non remboursée par l’Assurance Maladie.\nRemboursement possible en fonction du contrat de votre mutuelle.",
acc2:"Le cabinet est au 19, à gauche du cabinet d’ostéopathie humaine. L’entrée et la salle d’attente sont différentes.\n🚪 La porte n’est ouverte qu’au moment de la consultation.\n🅿 Parking gratuit, juste en face du cabinet.\n🐕 Vous pouvez promener votre chien en attendant la consultation.",
ad:"La méthode C.O.R.P.S. est une approche posturale en ostéopathie. Le corps est travaillé des pieds à la tête, avec des techniques précises sur les cervicales et les côtes.\n\n• Entre les séances, évitez de dormir sur le ventre et de rester debout en appui sur une seule jambe.\n• Gardez votre traitement : ne l’arrêtez pas et ne le changez pas sans l’avis de votre médecin.\n• En cas de crise d’asthme ou de gêne pour respirer, appelez le 15.",
en:"La méthode C.O.R.P.S. est une approche posturale en ostéopathie, adaptée à l’âge de l’enfant. Le corps est travaillé des pieds à la tête.\n\n• Évitez que votre enfant s’endorme la tête penchée, en poussette ou en voiture, et qu’il dorme sur le ventre.\n• Ne le soulevez pas sous les bras.\n• Pas de trampoline après la séance.\n• Gardez son traitement : ne l’arrêtez pas et ne le changez pas sans l’avis de son médecin.\n• En cas de crise d’asthme ou de gêne pour respirer, appelez le 15."};
/* places montrées dans une journée, parmi les places libres : r = réparties (début, milieu, fin), d = plutôt au début, f = plutôt à la fin, t = boucher les trous (liste déjà classée). Même règle dans le relais. */
window.RDV_CHOIX=function (L, n, m, am) {
  var one = /^[DF]$/, p = function (A, k, m) { if (one.test(m)) { k = 1; m = m == "D" ? "d" : "f"; } if (A.length <= k) return A; if (k <= 0) return []; if (m == "d") return A.slice(0, k); if (m == "f") return A.slice(-k); if (k == 1) return [A[A.length >> 1]]; var o = [], i; for (i = 0; i < k; i++) o.push(A[Math.round(i * (A.length - 1) / (k - 1))]); return o; };
  if (am == "0") L = L.filter(function (x) { return x >= "12:30"; });
  if (m == "t") return L.slice(0, n).sort();
  L = L.slice().sort();
  var a = L.filter(function (x) { return x < "12:30"; }), b = L.filter(function (x) { return x >= "12:30"; });
  return a.length && b.length && n > 1 ? p(a, 1, am || m).concat(p(b, n - 1, m)) : b.length ? p(b, n, m) : p(a, n, am || m);
};
