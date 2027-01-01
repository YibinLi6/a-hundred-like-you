// The two joints in the languages that the page only names (see language-more.js), and in Hebrew, Thai, Vietnamese,
// Welsh and Serbian. A word that means something else, too, counts only in a form or in company that is clear: "kelio"
// is also Lithuanian for "of the road", "bedro" is a thigh in Croatian, and "kuku" is a fingernail in Indonesian.

// For folded text: without capitals, accents or punctuation. None of these may be a word of English or of the page's
// own languages: "polvere" is Italian for dust, "terden" Turkish for "of sweat" and "za kółkiem" Polish for "at the wheel".
const FOLDED = {
  knee: [
    "polvi(?!ll|lh|nh|sc|to)\\w*|polve(?:n|a|en|ss\\w*|st\\w*|ll\\w*|lt\\w*|t|ni|si|ns\\w*|ga|ks|d)?|polv", // Finnish, Estonian
    "tekopolv\\w*",
    "knae(?:et|ene|er|erne)?|knae(?:protes|alloplast|operat|led|skal|smert|kirurg)\\w*", // Danish
    "kne(?:et|ets)?|knaer(?:ne)?|kne(?:protes|operasj|ledd|smert|skal|kirurg)\\w*", // Norwegian
    "knaet|kna(?:protes|operation|led|skal|smart|artros)\\w*", // Swedish, typed without the dots
    "hneð|hnenu|hnjam|hneadger\\w*|hneskipt\\w*", // Icelandic
    "kolj?en(?:o|a|e|u|i|em|om|ou|ama|ami|ech|ach|ima)|kolenn\\w*|koljenn\\w*", // Czech, Slovak, Croatian, Slovenian
    "terd(?:em|emben|emet|emre|emmel|emnek|elni|kalacs\\w*|protez\\w*|mutet\\w*|izulet\\w*|fajdal\\w*|csere\\w*)?", // Hungarian
    "(?:kelio|keliu) (?:sanar|endoprotez|protez|keitim|operacij|skausm)\\w*", // Lithuanian
    "celis|celgal\\w*|cela (?:locitav|endoprotez|protez|operacij|nomain)\\w*", // Latvian
    "gju(?:ri|rin|rit|re|ret|nje|njet|njeve)?", // Albanian
    "genoll\\w*", // Catalan
    "lutut(?:nya|ku|mu)?", // Indonesian
    "tuhod", // Filipino
    "magoti|goti (?:langu|lako|lake|jipya|linauma)|(?:upasuaji|maumivu) (?:ya|wa) goti", // Swahili
    "kniee|knie(?:vervang|operasie|pyn)\\w*", // Afrikaans
    "gh?luine?|ghlun|nglui?n|gluini", // Irish
    "(?:pen|ben|phen|mhen) glin|(?:pen|ben|phen|mhen)glin\\w*|gliniau", // Welsh
    "khop goi", // Vietnamese
    "ghu?tn(?:a|e|o|on)", // Hindi, Urdu
    "godd(?:a|e|ey|eya|ian)|goda (?:badal|badli|badlan|operation|dard)\\w*", // Punjabi
  ],
  hip: [
    "\\w*lonk(?:ka|kaa|kan|kani|at|assa|asta|alle|ien|kia|issa)\\w*|lonkk\\w*", // Finnish
    "puus|puusa\\w*", // Estonian
    "hoft(?:e|en|er|erne|erna|a|an|ene|es|ens)?|hofte?(?:led|prot|operat|operasj|byt|skift|smert|smart|alloplast|kul|kirurg|artros)\\w*", // Swedish, Danish, Norwegian
    "mjo[dð]m\\w*|mja[dð]m\\w*|mjo[dð]n\\w*", // Icelandic
    "kycel|kycl\\w*|kyceln\\w*", // Czech
    "(?:nove|noveho|lave|laveho|prave|praveho|operovane|operovaneho|umele|umeleho) bedr(?:o|a|e|om)|bedrov\\w* kl\\w?b\\w*|(?:endoprotez\\w*|protez\\w*|vymen\\w*|nahrad\\w*|operaci\\w*) bedr(?:a|oveho)", // Slovak
    "csipo(?!s|g)\\w*", // Hungarian
    "kuk(?:om|ovi|ova|ovima)|(?:operacij\\w*|protez\\w*|endoprotez\\w*|zamjen\\w*|zamen\\w*|bolov\\w* u) kuk[au]|bol u kuku|(?:novi|novog|lijevi|lijevog|desni|desnog|levi|umjetni|moj|mog) kuk[au]?|kuk (?:me |mi )?boli|boli (?:me |mi )?kuk", // Croatian
    "kolcn\\w*|(?:operacij\\w*|protez\\w*|endoprotez\\w*|zamenjav\\w*|novega|levega|desnega|umetnega) kolka", // Slovenian
    "(?:klubo|klubu) (?:sanar|endoprotez|protez|keitim|operacij|skausm)\\w*|skauda (?:\\w+ )?kluba|kluba skauda", // Lithuanian
    "gurnu locitav\\w*", // Latvian
    "kerdhokull\\w*|(?:protez\\w*|operacion\\w*) (?:e |te )?kofsh\\w*", // Albanian
    "malucs?", // Catalan
    "pinggul(?:nya|ku|mu)?|(?:sendi|ganti) panggul", // Indonesian
    "balakang", // Filipino
    "nyonga", // Swahili
    "kunstheup(?:en)?|heup(?:vervang|operasie|operatie|prothese|pyn)\\w*", // Afrikaans, Dutch
    "(?:c|ch|gc)romain?", // Irish
    "(?:glun|clun) newydd|newid (?:clun|glun)|nghlun|cluniau", // Welsh
    "khop hang", // Vietnamese
    "koo?lh(?:a|e|o|on)", // Hindi, Urdu
    "chukn[ae] (?:badal|badli|badlan|operation)\\w*", // Punjabi
  ],
};

// For the text as it was written, where only its accents or its own script make a word clear. Between letters.
const WRITTEN = {
  knee: [
    "knä(?:et|ets|n|na|nas|s)?",
    "knä(?:protes|operation|led|byte|skål|smärt|artros)\\p{L}*", // Swedish
    "hné(?:ð|ið|nu|s|sins|inu)?|hné(?:aðgerð|skipt|lið)\\p{L}*|hnjá\\p{L}*", // Icelandic
    "térd\\p{L}*", // Hungarian
    "kelį|kelio (?:sąnar|endoprotez|protez)\\p{L}*|(?:operuot|dirbtin)\\p{L}* keli(?:s|o|ui)", // Lithuanian
    "ceļgal\\p{L}*|ceļa (?:locītav|operācij|nomaiņ)\\p{L}*", // Latvian
    "gh?lúin(?:e)?|ghlún", // Irish
    "(?:ben|phen|mhen|pen)-lin", // Welsh
    "кољен\\p{L}*", // Serbian
    "(?:ו|ש)?(?:ה|ב|מה)?(?:ברך|ברכיים)", // Hebrew
    "(?:đầu|khớp) gối", // Vietnamese
  ],
  hip: [
    "mjöð[mn]\\p{L}*|mjað(?:m|ar)\\p{L}*", // Icelandic
    "kolk(?:u|om)?", // Slovenian. Written: Polish "kółko" is a wheel
    "klubo (?:sąnar|endoprotez|protez)\\p{L}*|skauda (?:\\p{L}+ )?klubą|klubą skauda", // Lithuanian
    "gūž[aāsuiuo]\\p{L}*|gurn(?:s|a|u|am|ā|i|os|iem)", // Latvian
    "кук(?:ом|ова|овима)?|(?:замен|протез|операциј)\\p{L}* кука", // Serbian
    "(?:ו|ש)?(?:ה|ב|ל)?(?:מפרק|החלפת|תותב|ניתוח) ה?ירך", // Hebrew
    "khớp (?:háng|hông)|thay (?:háng|khớp háng)", // Vietnamese
  ],
};
// Thai is written without spaces between its words.
const ANYWHERE = { knee: "เข่า", hip: "สะโพก" };

export const MORE_JOINTS = Object.fromEntries(
  Object.keys(FOLDED).map((joint) => [
    joint,
    {
      folded: new RegExp(`\\b(?:${FOLDED[joint].join("|")})\\b`),
      written: new RegExp(
        `(?<![\\p{L}\\p{M}])(?:${WRITTEN[joint].join("|")})(?![\\p{L}\\p{M}])|${ANYWHERE[joint]}`,
        "iu",
      ),
    },
  ]),
);
