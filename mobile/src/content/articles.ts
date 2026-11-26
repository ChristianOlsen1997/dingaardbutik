export type ArticleSource = { id: string; label: string; url: string };
export type ArticleSection = { title: string; paragraphs: string[]; bullets?: string[]; sourceIds?: string[] };
export type Article = {
  slug: string; title: string; excerpt: string; category: string; author: string;
  dateLabel: string; intro: string; sections: ArticleSection[]; sources: ArticleSource[];
};
export const articles: Article[] = [{
  slug: "graesfodret-koed",
  title: "Græsfodret kød – hvad er forskellen?",
  excerpt: "Græs hele livet eller kun om sommeren? Forstå foderet, fordelene og de spørgsmål, der er værd at stille din producent.",
  category: "Råvarer",
  author: "Din Gårdbutik",
  dateLabel: "1. november 2026",
  intro: "En ko på en grøn mark fortæller noget om dens liv. Men billedet fortæller ikke, hvad den får at spise resten af året – eller i månederne før slagtning. Her ser vi nærmere på græsfodret oksekød, hvad der kan være godt ved det, og hvorfor det betaler sig at spørge ind til den enkelte gård.",
  sections: [
    {
      title: "Græsfodret og på græs er to forskellige ting",
      paragraphs: [
        "Græsfodring handler om foderet. Græsning handler om, at dyret selv går ude og æder. En ko kan gå på græs om sommeren og samtidig få korn. Den kan også få en græsbaseret ration på stald om vinteren.",
        "En helt græsbaseret fodring kan bestå af frisk græs og andre foderplanter som kløver samt hø og græsensilage uden for græsningssæsonen. Hø er tørret foder; ensilage er konserveret ved gæring. Kalvens mælk og nødvendige mineraler er ikke det samme som at fodre med korn.",
        "Derfor er et godt første spørgsmål: Hvad mener I helt konkret med græsfodret – og gælder det også den sidste del af dyrets liv?"
      ],
      sourceIds: ["cornell"],
    },
    {
      title: "Tre måder at fodre på",
      paragraphs: ["Beskrivelserne her er praktiske eksempler, ikke tre officielle danske mærkningsklasser. De hjælper dig med at få en mere præcis samtale med producenten."],
      bullets: [
        "Græsbaseret helt frem til slagtning: Dyret får græs og andet grovfoder fra eksempelvis kløver, hø og græsensilage, uden en afsluttende periode med kornfodring.",
        "Græs med tilskud: Dyret græsser eller får grovfoder, men får også kraftfoder. Det kan være energirigt eller proteinrigt foder, eksempelvis korn eller proteinråvarer. Spørg både hvad og hvor meget.",
        "Græs først, korn til sidst: Dyret har været på græs, men slutfodres med en ration med mere korn før slagtning. På engelsk kaldes det ofte grain-finished. Den sidste fodringsperiode kan ændre fedtsammensætning og marmorering."
      ],
      sourceIds: ["cornell", "finishing"],
    },
    {
      title: "En anden fedtsammensætning",
      paragraphs: [
        "Forskningen finder ofte mere omega-3 i græsfodret oksekød og et lavere forhold mellem omega-6 og omega-3. Græsfodret kød er også ofte magrere. Det kan være en fordel, hvis du foretrækker kød med mindre fedt, men det gælder ikke alle dyr og udskæringer.",
        "Der er stor variation. En nyere undersøgelse af kød fra nordamerikanske producenter fandt, at nogle græsfodrede prøver havde en fedtsyreprofil, der lignede de kornfodrede. Race, foderets sammensætning og slutfodring spiller ind. Resultaterne kan derfor ikke bruges som en næringsdeklaration for en bestemt dansk gårdbutik.",
        "En forskel i næringsstoffer er heller ikke i sig selv dokumentation for, at en bestemt bøf giver bedre helbred. Vi synes, det er mere nyttigt at kende producentens praksis end at gøre græsfodret kød til et sundhedsløfte."
      ],
      sourceIds: ["nutrition", "variation"],
    },
    {
      title: "Smag er også en del af valget",
      paragraphs: [
        "Foderet kan sætte sit præg på både duft og smag. Græsfodret oksekød beskrives i nogle undersøgelser med mere græsagtige eller urteprægede smagsnoter. Om du foretrækker det, er en smagssag.",
        "Kornfodring giver ofte mere fedt i musklen – det, vi kalder marmorering. Græsfodring er derfor ikke en garanti for hverken mere mørt eller mere saftigt kød. Race, alder, modning og tilberedning er også vigtige. Spørg gerne producenten, hvilken udskæring der passer til den ret, du vil lave."
      ],
      sourceIds: ["nutrition", "penn"],
    },
    {
      title: "Græsning kan gøre noget godt for naturen",
      paragraphs: [
        "Når kvæg græsser på naturarealer, kan de hjælpe med at holde landskabet åbent. Bid og tramp skaber variation og små åbninger, som kan give plads til planter og insekter. Her kan kødet være forbundet med en konkret naturplejeindsats.",
        "Effekten afhænger af området og måden, det bliver græsset på. Aarhus Universitet fremhæver, at både for få og for mange dyr kan skade biodiversiteten. En intensiv græsmark til foderproduktion og en varieret natureng er heller ikke den samme slags levested. Spørg, hvor dyrene går, og hvad græsningen skal bidrage til."
      ],
      sourceIds: ["nature"],
    },
    {
      title: "Dyrevelfærd kræver mere end græs",
      paragraphs: [
        "At gå ude giver dyrene mulighed for at bevæge sig og græsse. Men ordet græsfodret fortæller ikke alene, om de trives. Der skal være passende føde, vand, hvilemuligheder og omsorg for syge eller skadede dyr.",
        "Det relevante er hele pasningen gennem året. Spørg til vinterforhold, tilsyn og dyrenes mulighed for at søge læ og tørre liggepladser. Et smukt sommerbillede er kun et øjebliksbillede."
      ],
      sourceIds: ["welfare"],
    },
    {
      title: "Økologisk er ikke det samme som kun græs",
      paragraphs: [
        "Økologisk kvægbrug har krav til blandt andet foder og adgang til græsning, men økologi betyder ikke, at dyret aldrig får korn eller andet kraftfoder. Omvendt fortæller græsfodring ikke, om gården er økologisk certificeret.",
        "De to oplysninger kan supplere hinanden. Vil du vide, om kødet både er økologisk og produceret uden kornfodring, skal du spørge til begge dele."
      ],
      sourceIds: ["organic"],
    },
    {
      title: "Og hvad med klimaet?",
      paragraphs: [
        "Naturpleje og klimaaftryk er forskellige spørgsmål. Kvæg udleder metan, også når de lever af græs. Bedre græsning kan under bestemte forhold øge jordens kulstoflager, men det gør ikke automatisk kødet klimaneutralt eller mere klimavenligt end andet oksekød.",
        "Der kan være gode grunde til at støtte en producent, der arbejder med græsning og naturpleje. Men et løfte om lavere klimaaftryk kræver dokumentation for den konkrete produktion – ikke bare ordet græsfodret."
      ],
      sourceIds: ["climate"],
    },
    {
      title: "Fem spørgsmål til din producent",
      paragraphs: ["Du behøver ikke være foderekspert. Start med at være nysgerrig:"],
      bullets: [
        "Hvad spiser dyrene om sommeren og om vinteren?",
        "Får de korn eller andet kraftfoder – og hvor meget?",
        "Ændrer I fodringen i månederne før slagtning?",
        "Hvor længe går dyrene ude, og hvordan bliver de passet om vinteren?",
        "Græsser de på naturarealer, og hvad er formålet med græsningen?"
      ],
    },
    {
      title: "Kend gården bag kødet",
      paragraphs: [
        "For os er det interessante ved græsfodret kød forbindelsen mellem råvaren, dyret og stedet. Muligheden for at stille spørgsmål og vælge en producent, hvis måde at arbejde på passer til det, du gerne vil støtte.",
        "Besøg en gårdbutik, spørg ind til foderet, og smag dig frem. Det bedste valg begynder med at vide lidt mere om det, du lægger på tallerkenen."
      ],
    },
  ],
  sources: [
    { id: "cornell", label: "Cornell Cooperative Extension · Græsfodring, græsning og slutfodring", url: "https://cce.cornell.edu/jefferson/difference-between-grass-fed-pasture-raised-and-grain-finished-meat" },
    { id: "finishing", label: "Aldai m.fl. · Betydningen af slutfodring med kraftfoder", url: "https://pubmed.ncbi.nlm.nih.gov/22440357/" },
    { id: "nutrition", label: "Daley m.fl. (2010) · Forskningsoversigt om fedtsyrer og smag", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2846864/" },
    { id: "variation", label: "Forskningsstudie · Variation mellem græs- og kornfodret oksekød", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13012854/" },
    { id: "penn", label: "Penn State Extension · Produktion, fedtindhold og mørhed", url: "https://extension.psu.edu/grass-fed-beef-production" },
    { id: "nature", label: "Aarhus Universitet · Naturlig græsning og biodiversitet", url: "https://ecos.au.dk/forskningraadgivning/temasider/biodiversitet-i-aadale/genopretning/naturlig-graesning" },
    { id: "welfare", label: "Aarhus Universitet (2026) · Naturpleje og dyrevelfærd", url: "https://dca.au.dk/aktuelt/nyheder/vis/artikel/kan-vi-finde-balancen-mellem-biodiversitet-og-dyrevelfaerd-i-naturpleje" },
    { id: "organic", label: "Innovationscenter for Økologisk Landbrug · Regler for økologisk kvægbrug (2025, PDF)", url: "https://icoel.dk/media/4ichyznb/regler-for-oekologisk-kvaeghold-2025_enkeltsider.pdf" },
    { id: "climate", label: "University of Oxford · Grazed and Confused? (2017)", url: "https://www.oxfordmartin.ox.ac.uk/news/2017-news-grazed-and-confused" },
  ],
}];
export function readingMinutes(article: Article) {
  const words = [article.intro, ...article.sections.flatMap(s => [s.title, ...s.paragraphs, ...(s.bullets ?? [])])].join(" ").split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}
