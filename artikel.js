"use strict";
/* Standardartikel. Schreibweise: Name|Symbol|Suchwörter
   * vor dem Namen = Grundvorrat (hat man meist daheim, wird beim Übernehmen nicht vorausgewählt)
   - vor dem Namen = kommt nicht in die Liste „Mag ich nicht“ */
const KATEGORIEN = [
{ id: "obst", name: "Obst & Gemüse", icon: "carrot", farbe: "p-salbei", artikel: `
Äpfel|apple
Bananen|banana
Birnen|pear
Zitronen|lemon|zitrone zitronensaft
Limetten|lemon|limette
Orangen|citrus|orange
Weintrauben|grape
Erdbeeren|berry
Himbeeren|berry
Heidelbeeren|berry|blaubeeren
Marillen|cherry|aprikosen
Zwetschken|cherry|pflaumen
Kirschen|cherry
Mango|pear
Ananas|sprout
Melone|melon
Avocado|avocado
Tomaten|tomato|paradeiser
Cocktailtomaten|tomato|kirschtomaten paradeiser
Gurke|cucumber|salatgurke
Paprika|pepper
Zwiebeln|onion|zwiebel
Rote Zwiebeln|onion|zwiebel
Jungzwiebeln|onion|frühlingszwiebeln lauchzwiebeln
Knoblauch|onion
Erdäpfel|potato|kartoffeln
Süßkartoffeln|potato
Karotten|carrot|möhren
Sellerie|leaf
Pastinaken|carrot
Lauch|leaf|porree
Zucchini|cucumber
Melanzani|eggplant|aubergine
Kürbis|pumpkin|hokkaido
Brokkoli|tree
Karfiol|tree|blumenkohl
Kohlsprossen|leafy|rosenkohl
Weißkraut|leafy|weißkohl kraut
Rotkraut|leafy|rotkohl blaukraut
Blattspinat|leafy|spinat
Häuptelsalat|leafy|kopfsalat grüner salat
Vogerlsalat|leafy|feldsalat
Rucola|leafy
Fisolen|bean|grüne bohnen
Spargel|sprout
Champignons|mushroom|pilze schwammerl
Eierschwammerl|mushroom|pfifferlinge pilze
Rote Rüben|onion|rote bete
Radieschen|onion
Ingwer|potato
Chili|pepper
Petersilie|sprout|kräuter
Schnittlauch|sprout|kräuter
Basilikum|sprout|kräuter
Koriander|sprout|kräuter
Dill|sprout|kräuter
Rosmarin|sprout|kräuter
Thymian|sprout|kräuter` },
{ id: "brot", name: "Brot & Gebäck", icon: "bread", farbe: "p-sand", artikel: `
Brot|bread
Semmeln|bread|brötchen
Toastbrot|toast
Baguette|croissant
Vollkornbrot|bread
Weckerl|bread
Burgerbrötchen|burger|burger buns
Tortillas|pizza|wraps
Fladenbrot|pizza
Knödelbrot|bread|semmelwürfel
Croissants|croissant
Blätterteig|cake
Pizzateig|pizza
Strudelteig|cake` },
{ id: "milch", name: "Milch, Eier & Käse", icon: "milk", farbe: "p-fels", artikel: `
Milch|milk
Hafermilch|milk
Eier|egg|ei
Butter|butter
Schlagobers|milk|sahne obers
Sauerrahm|bowl|saure sahne
Crème fraîche|bowl
Naturjoghurt|bowl|joghurt
Griechischer Joghurt|bowl
Fruchtjoghurt|bowl
Topfen|bowl|quark
Frischkäse|cheese
Bergkäse|cheese|käse gouda
Käse in Scheiben|cheese|gouda
Parmesan|cheese|käse
Mozzarella|cheese|käse
Feta|cheese|schafkäse
Reibkäse|cheese|geriebener käse
Halloumi|cheese|grillkäse
Skyr|bowl` },
{ id: "fleisch", name: "Fleisch & Fisch", icon: "meat", farbe: "p-ton", artikel: `
Faschiertes|meat|hackfleisch hack faschiert
Hühnerbrust|drumstick|hähnchenbrust huhn chicken
Hühnerkeulen|drumstick|hähnchen huhn
Putenfleisch|drumstick|pute truthahn
Schweinsschnitzel|ham|schwein
Schweinsfilet|ham|schweinefilet schwein lungenbraten
Rindfleisch|beef|gulaschfleisch rind
Rindersteak|beef|steak rind
Speck|bacon|schinkenspeck
Schinken|ham
Salami|sausage
Leberkäse|ham
Würstel|sausage|würstchen frankfurter
Bratwürste|sausage|bratwurst
Käsekrainer|sausage
Lachs|fish|lachsfilet
Forelle|fish
Thunfisch|can|dose
Fischfilet|fish|kabeljau seelachs
Garnelen|shrimp|shrimps
Räucherlachs|fish
Tofu|box|vegetarisch` },
{ id: "vorrat", name: "Nudeln, Reis & Vorrat", icon: "wheat", farbe: "p-sand", artikel: `
Spaghetti|bowlc|nudeln pasta
Penne|bowlc|nudeln pasta
Bandnudeln|bowlc|tagliatelle nudeln pasta
Hörnchen|bowlc|nudeln pasta fleckerl
Lasagneblätter|layers|nudeln pasta
Suppennudeln|bowlc|nudeln
Asianudeln|bowlc|mie nudeln ramen
Gnocchi|bowlc
Reis|bowl|basmati
Risottoreis|bowl
Couscous|bowl
Rote Linsen|bean
Tellerlinsen|bean|linsen
Kichererbsen|bean
Kidneybohnen|bean|bohnen
Mais|wheat|kukuruz
Passierte Tomaten|jar|paradeiser sugo
Gehackte Tomaten|can|paradeiser dose
Tomatenmark|jar|paradeismark
Kokosmilch|can
Pesto|jar
Oliven|bean
Essiggurkerl|jar|gewürzgurken
Sauerkraut|jar
*-Mehl|bag
Grieß|bag
*-Semmelbrösel|bag|paniermehl
*-Zucker|cube
*-Staubzucker|cube|puderzucker
*-Vanillezucker|cube
*-Backpulver|bag
Germ|bag|hefe
Haferflocken|wheat
Müsli|wheat
Honig|jar
Marmelade|jar|konfitüre
Nutella|jar
Preiselbeeren|jar
Apfelmus|jar
Walnüsse|nut|nüsse
Mandeln|nut|nüsse
Erdnüsse|nut|nüsse
Rosinen|grape
Erdnussbutter|jar` },
{ id: "wuerze", name: "Öl, Essig & Gewürze", icon: "salt", farbe: "p-leinen", artikel: `
*-Salz|salt
*-Pfeffer|salt
*-Olivenöl|bottle|öl
*-Öl|bottle|sonnenblumenöl rapsöl pflanzenöl
*-Essig|bottle
*-Balsamico|bottle|essig
*Senf|jar
*Ketchup|bottle
Mayonnaise|jar
*Sojasauce|bottle
*-Gemüsesuppe (Würfel)|cube|gemüsebrühe suppenwürfel
*-Rindsuppe (Würfel)|cube|rinderbrühe suppenwürfel
*-Paprikapulver|salt
*Currypulver|salt|curry
Currypaste|jar|curry
*Kreuzkümmel|salt|cumin
*-Oregano|sprout
*Majoran|sprout
*Kümmel|salt
*-Muskatnuss|nut
*Zimt|salt
*-Lorbeerblätter|leaf
*Chiliflocken|pepper
Sesam|salt
Teriyakisauce|bottle` },
{ id: "tk", name: "Tiefkühl", icon: "snow", farbe: "p-fels", artikel: `
-Tiefkühlpizza|pizza
-Pommes|potato
Erbsen|bean
-TK-Gemüse|snow
Cremespinat|leafy|spinat
Fischstäbchen|fish
-TK-Beeren|berry
-Eis|icecream` },
{ id: "snacks", name: "Süßes & Snacks", icon: "candy", farbe: "p-ton", artikel: `
Schokolade|candy
-Kekse|cookie
-Gummibärchen|candy|haribo
-Chips|popcorn
-Popcorn|popcorn
-Soletti|popcorn|salzstangen
-Müsliriegel|candy
-Manner Schnitten|cookie|waffeln
-Kuchen|cake` },
{ id: "getraenke", name: "Getränke", icon: "glass", farbe: "p-salbei", artikel: `
-Mineralwasser|bottle|wasser sprudel
-Apfelsaft|glass
-Orangensaft|glass
-Cola|soda
-Limonade|soda|almdudler
-Eistee|soda
-Kaffee|coffee
-Tee|teapot
-Kakao|coffee
-Bier|beer
*Weißwein|wine
*Rotwein|wine
-Prosecco|wine|sekt` },
{ id: "haushalt", name: "Haushalt", icon: "spray", farbe: "p-leinen", artikel: `
-Klopapier|toilet|toilettenpapier wc-papier
-Küchenrolle|toilet
-Taschentücher|box
-Müllsäcke|trash
-Spülmittel|bottle|geschirrspülmittel
-Geschirrspültabs|cube
-Waschmittel|wash
-Weichspüler|wash
-Allzweckreiniger|spray|putzmittel
-WC-Reiniger|spray
-Schwämme|box
-Alufolie|toilet
-Frischhaltefolie|toilet
-Backpapier|toilet
-Batterien|battery
-Kerzen|candle` },
{ id: "pflege", name: "Pflege & Drogerie", icon: "drop", farbe: "p-fels", artikel: `
-Zahnpasta|drop
-Zahnbürste|brush
-Shampoo|bottle
-Duschgel|bottle
-Seife|drop
-Deo|spray
-Handcreme|drop
-Wattepads|box
-Rasierklingen|brush
-Tampons|box
-Pflaster|plaster
-Katzenfutter|paw
-Hundefutter|paw` },
{ id: "eigene", name: "Eigene Artikel", icon: "star", farbe: "p-sand", artikel: `` },
];
