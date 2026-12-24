// What people ask in English. asks.js says what the lines are for, and phrases.js how they are written.
export default {
  // Ways to ask that sound like something else.
  quiet: `do/does/did/will/would/can/could/has/is a/an/the/my/her/his/this/your new/knee/hip/joint/operation/op/surgery/replacement | do/does/did/will/would new/knee/hip/surgery
    how do/can i/we use this/it | how do/can i/we start/begin | im afraid i/that/not/so`,
  training: "exercis*/excercis*/physio*/prehab*/rehab*/training/train/lesson/lessons/class/classes/practice/practise/practising/practicing/weights/massage/acupuncture/hydrotherapy/balance",
  n: "0*/1*/2*/3*/4*/5*/6*/7*/8*/9*",
  and: "and/or",
  bare: `what/whats/which/who/whom/when/where/why/how/anything/something/nothing/everything/else/other/others/thing/things/way/ways | help*/work/works/worked/working/useful/use/good/better/best/well/improve*/make/makes/difference/matter/matters/possible/sure
    try/tried/start/begin/take/takes/need/needed/happen*/expect/know/tell | long/soon/often/much/many/most/more/quickly/fast/sooner/faster/quicker/really/actually/now/then/first/next/later/afterwards/after/before/today/time/times | people/person/someone/anyone/everyone
    research/study/studies/evidence/proof/proven/shown/science | few/early/life/daily/manage/cope/doesnt/dont/didnt/isnt
    | advice/advise/advises/recommend*/suggest*/tip/tips/idea/ideas/any`,
  wish: "want/wants/wish/wishes/hope/hopes/love/miss/misses/dream/dreams/dreaming/long | able to | again/also/too",
  us: "i/we/she/he/they/mum/mom/dad/mother/father/husband/wife/somebody/someone",

  sheet: `question/questions for the/my/our/her/his/a/when | question/questions to ask/take | question/questions i/we can/could/should ask | what should/can/could/do/does/shall @us … ask
    write/make/print … sheet/questions/list`,
  hospital: "my/our/her/his/their hospital | my/our/her/his/their own/local hospital",

  science: "proof/proven/proved/evidence/research/researched/study/studies/trial/trials/science/scientific",
  without: "if … dont/doesnt/not have it/surgery | if … wait/waited | if … dont/doesnt/not have the/this/an operation/op/surgery/replacement | without having it/surgery | alternative/alternatives to it/the/an/surgery/having",
  evidence: `what/anything/something/nothing … help/helps/helped | what works/worked/improves | anything/something … works/worked/improves/gets | does/did … help/helped/work/worked
    would/could/can/will/do @training … help/work/do/make | would/could/can/do it/that/they/these/those … help/work/do | make/makes/made a/any/much/no … difference | any/much good/use/point … for/to/in/doing/with/having
    @training … worth/useful/pointless/point | worth … @training | in/to that/it really | there anything/something/any in/to | does it matter | does … actually/really | has/have anyone/anybody/somebody/they … found/tried/looked | be helped | @science | @without
    been/was/were/actually shown/tested/tried/proven/studied | is it true that | @training … better | better than @training/nothing/without/having/doing/waiting | which/what is/are/works better/best | sooner/faster/quicker | how common/likely | show/shown/teach/taught/train me/him/her/us/them/people how/to
    what can/could i/we/she/he/they/you/people do | how can/could/do/to … better/improve/learn/practise/practice/train/strengthen/stronger | how many … drive/driving/drove | people … drive/driving/drove
    how long … wait/waiting | waiting list/lists/time/times | choose/pick/change/switch … hospital/hospitals | another/different/other hospital/hospitals | elsewhere`,
  onEvidence: `@training | muscles | approach/anterior/posterior/robot*/keyhole/cement* | instead of/without/avoid/avoiding surgery/operation/the/an/a/having/op | alternative/alternatives | disappointed/regret*/expectations
    still … pain/painful/painfull/sore/hurts/hurting | pain/painful/painfull/hurts … months/years | more help/support/appointments | second opinion | referr*/refer`,
  may: `may @us | when @us can/could/may/might/will/should | when can/may/could/will/would/should/do/does/is/are/did | when to/stitches/stiches/staples/clips | how soon | how long | how many days/weeks/months/nights | how quickly/fast | how much … can/may/should @us
    safe/ok/okay/alright/fine/allowed/normal/dangerous/harmful/wise to/if/that/when/after | all right to/if | too soon/early to | am/is/are/was @us … allowed/supposed/meant/permitted | must @us
    can/could @us … yet/now/already/tonight/today/tomorrow/straightaway | can/could … straight/right away | can/could … at first | can/could … in the first | can/could … days/weeks after/later | do/does @us … have to
    what if i/we/she/he/it/the/my | what happens if/when | who/whom do/should/can/would/must i/we/she/he | who to ring/call/phone/tell/ask | should i/we/she/he be phoning/ringing/calling/worried | should i/we/she/he call/ring/phone/worry | i/we/she/he should ring/call/phone`,
  howTo: `should/shall @us … use/take/wear/keep/sleep/lie/put/bring/sit/move/stop/avoid/eat/drink/ice/raise/bend/do/get/let/carry/lift/start/tell/say/buy/rest/walk/push/stay
    what do/will/would/should/must/ought/shall/does @us … need/do/doing/have/get/bring/buy/avoid/wear/eat/prepare/pack | what to do/buy/get/bring/avoid/wear/pack/prepare/watch | things/stuff/anything to buy/get/bring/avoid
    how do/can/should/will/would/must/am/is/are/does @us/you/people | how to | best/right/safe/safest way/position | which leg/foot/side/way/shoes/chair | do/does/will/would @us … need | will @us … manage/cope`,
  onRecovery: `stitch*/stich*/staples/clips/bandage*/wound/scar/ooz*/stocking*/clot/clots/thinner*/injection*/painkiller*/codeine/morphine/tablet*/paracetamol/ibuprofen/constipat*/bowel*/catheter/laxative*/swelling/swollen/bruis*/ice/icing/pillow/pillows
    crutch*/stick/sticks/frame/rail/rails/banister/grabber/rugs/vacuum*/hoover*/housework/insur*/licence/boss/employer/ward/discharge* | toilet/loo seat | sick/fit note | bath or shower | live/living/lives alone | on my/her/his own
    by myself/herself/himself | first few/days/day/week/weeks/night/nights/month/months | early days/weeks | come/get/go/coming/going/back home | come/coming out | at home after | get/getting/be/house/home ready | prepare/preparing`,

  went: "how did/was/were/well/good/is/are/has/have | what/how about | result/results | any good",
  worse: "worse | better | best | any good | good/bad/safe hospital/surgeon/place/one | is it/this/that good/bad | how good/bad",
  compare: `is/are that/this/it/those/these/@n … lot/much/many/few/little/low/high/normal/usual/average/common | above/below average | compared to/with | for everyone/everybody`,
  meaning: `my/me/i … chance/chances/odds | chance/chances/odds … me/my/i | i/ill/im … likely/unlikely | percent/cent chance | what do/does/did this/that/it/these/those/they/the/usual/@n … mean/say/tell | what this/that/it/the … mean/means | mean/means for/to me/us/her/him/my/our/mum/mom/dad
    dont/not/cant/cannot understand/follow | dont/not get it/this/that | explain this/that/it/the/to | what am i looking/seeing`,
  wrong: `what/anything/something/things/it/this/that … go/goes/went/going wrong | complication* | what/which/any/the/main/biggest/are risk/risks/danger/dangers | how risky/dangerous | is it/this/that/surgery risky/dangerous
    the/this/an operation/op/surgery risky/dangerous | worst … happen`,
  safe: "safe for me/us/him/her/them/someone/somebody/my/mum/mom/dad | safe to have/operate | safe at | at my/her/his age | risky/dangerous for me/us/him/her/my/mum/mom/dad | someone/somebody like me/her/him … risk/safe",
  safeAlone: `is it/this/that/surgery safe | is it/this/that/surgery safe here | ~ safe | ~ safe here | ~ knee/hip/replacement/operation/surgery safe | how safe is it/this/that/surgery | how safe ~ | how safe ~ knee/hip/replacement/operation/surgery
    is it/this/surgery safe for people/everyone/patients | is it/this/that a risk`,
  ill: "heart/diabetes/diabetic/pressure/asthma/copd/cancer/kidney/kidneys/liver/stroke/pacemaker/epilepsy/overweight/bmi/obese/weight/smoke/smoker/dementia/parkinsons/osteoporosis/anaemia/angina/cholesterol",
  doctor: `can/could/may/will/would/should @us … have/get it/the/an/this/a/surgery … @ill | @ill … can/could/may/will/would @us … have/get it/the/an/this/surgery/operated | safe … with/if/despite … @ill | too fat/heavy/ill/weak/frail/overweight … for/to
    can/could/may/should/shall/do/must @us … stop/stopping/skip/change/halve/leave … @ill … tablet*/pill/pills/medicine*/medication/drugs | stop/skip/leave … warfarin/apixaban/aspirin/insulin/metformin/statins/steroids/hrt
    take/taking/have/use … with/on/if … @ill/warfarin/apixaban/aspirin/insulin/metformin/steroids`,
  food: `what/which/when/how/can/could/may/must/should/do/does/is/am/are/anything/something/nothing/allowed … eat/eating/eaten/drink/drinking/foods/alcohol/wine/beer/coffee/tea/breakfast/grapefruit/vitamin/vitamins/supplement/supplements
    diet/diets/fasting/vitamins/supplements/alcohol | what/which/special/certain/any/kind food | kind of food | have/need/got to fast | should/must/do @us fast | empty stomach`,
  behind: `only/just/mere/merely @n | @n … cant/cannot/couldnt/dont/didnt/wont | that/this/it all | the best it/there/you | not/isnt/arent … many/much/great/brilliant/lot | is/are/thats/its/seems/sounds/looks … few/low/poor | not very good/high
    why/so/very/too/that/how few/low | the/all others/rest | and others | other/remaining @n/ones/people | everyone/everybody else | ones who/that couldnt/cant/didnt/dont/did/could | most … cant/cannot/couldnt/dont/didnt
    good or bad | bad or good | is that/it/this good/bad | is that/it/this any/very/really/quite good/bad | isnt/not bad/good | before the operation/op/surgery | could/did/were they … before | than before
    hoped/hoping/expected/expecting/thought/wanted … more/better/higher | more/better/higher/fewer/less/lower/worse than that/i/we/expected/hoped | disappointing/disappointed/depressing/hopeless/pointless/discouraging | thats/that/its … awful/terrible/rubbish/dreadful/shocking/dismal/grim/worrying/scary/surprising/sad
    how many … cant/couldnt/didnt/dont/worse/better/same/failed/not | anyone/anybody/any/some/many/they get/got/getting/feel/end/ended/were … worse/better | doesnt/dont/didnt sound/look/seem … good/much/great/right/many/lot | why cant/couldnt/didnt they/the/more/people | what stopped them
    hardly/barely/almost anyone/anybody/any/nobody | low/small/poor number/figure/result/score | no hope/chance/point | not … hope/chance/odds`,
  behindAlone: "oh dear | oh no | blimey/crikey/gosh/wow/goodness/heavens/ouch/hmm/really/what | is that it",
  alike: `how old are/were/was they/these/those/the/most/people/everyone/everybody | what age/ages | my/same/their age | older/younger than me/i | were/are/was/did/do they/any/those/these/people … old/older/young/younger/over/under/men/women/fit/healthy/overweight/ill/sick/disabled/diabetic/diabetes/too
    how … like me/us/him/her | like me/us/him/her how/in | what/which way/ways | people like me/us/him/her | what … in common | who are/were they/these/those | who are/were the people/hundred/100/ones/others | comparable to | men or women | women or men
    how did/do you choose/pick/select/decide/match | how … chosen/picked/selected/matched | did/do they/any … have | they/these/theyre … like me | fitter/healthier/heavier/sicker/worse/better than me | how many people/patients/answers … asked/answered/counted/based/this | based on | who answered/replied/took | who did you ask/count
    what sort/kind/type of people/patients | real people/patients | compare/compared/comparing … me/us/him/her/mine`,
  coward: `i/im/me/hes/shes/he/she/we/mum/mom/dad … coward*/wimp*/wuss*/silly/daft/foolish/stupid/ridiculous/pathetic/overreacting/selfish/childish/fussing/fussy/feeble/spineless | a coward/wimp/wuss/baby/chicken | making a fuss
    is it … silly/stupid/daft/selfish/cowardly/wrong to be/feel/worry/wait/say`,
  afraid: `i/im/am/ive/shes/hes/she/he/mum/mom/dad/we/were … scared/frightened/terrified/petrified/panicking/dreading | afraid of | so/very/really/bit/too afraid | scares/frightens/terrifies me/her/him/us | nervous/anxious about | worried sick`,

  owner: `is/are this/that/it/you … nhs | nhs run/own/make/pay/behind | not the nhs | who is/are behind | who runs/made/makes/built/owns/owned/created/wrote this/the/it | who is responsible | who are you with/from
    is/are this/that/it/you … hospital/hospitals/trust/trusts/official page/site/website/desk | hospitals/trusts own page/site/website/desk | who pays/paid/funds/funded/finances/sponsors … this/it/page/site/you | are/is you/this/it/they … selling/sell | there a/any charge/fee/cost/catch | is this/it … free
    is this/it … scam/genuine/legit/advert/commercial/trustworthy | are you/they … from/with the/my/a … gp/surgery/hospital/doctors/company/practice/council | connected/linked/affiliated to/with … company/hospital/nhs | in it for you | what do you get
    make/makes/making money | run/made/owned/paid by | whose is/page/site/website | who set/put this/it | you/this … charity/company/business/government/university | work/working for | commission | the catch | is this … reliable/legitimate/real/proper/advertising | trust this/the page/site/website`,
  ownerAlone: "is this the/my hospital/trust | are you the/my hospital/trust | is this from the/my hospital/trust | are you with/at the/my hospital/trust",
  source: `where do/does/did/are/is/have … number/numbers/figure/figures/data/answers/information/this/that/these/it/they … from | where did/do you get | what are/is/whats the/your source/sources | whats the/your source/sources
    how old/recent is/are the/this/these/your number/numbers/figure/figures/data/answers | cant/cannot be right/true | too good to be true | how sure/accurate/reliable | is that/this/it really/actually true/right/correct | is that/this/it true/right/correct | made up | make/made this/it/that up
    raw data | what … based on | check these/the/those/your numbers/figures`,
  sourceAlone: "how do you know | how do you know this/that/it | how do you know all this/that",
  guide: `who am i | am i talking/speaking/chatting/writing/typing | who is this/it/that/there | whos this/there/that | is/are there/this/that/it/you … person/human/robot/bot/computer/machine/ai/chatbot/chatgpt/real | are/r you … nurse/doctor/surgeon/qualified/trained/alive/expert | on the other end | typing/writing this
    is there somebody/someone/anyone/anybody | is anyone/anybody/somebody/someone there | speak/talk to/with a/an/some/the … human/person/doctor/nurse | speak/talk to someone/somebody | have you had/got … knee/hip/one/it | trust you/what | your name`,
  guideAlone: "who/what are you | hello/hi/so/and who/what are you | and you | who are you then",
  page: `what is/does this page/site/website/desk … for/about/do/show | whats this/the page/site/website/desk … for/about | what can you/i/we do here | what can you/i/we do with/on this | what can you do for me | how does/do this/it/the … page/site/website work | how does/do this/it work/works | how do/can i/we use this/it | how do/can i/we start/begin`,
  pageAlone: "what is this/that/it | whats this/that/it | so/and/ok/hello/hi what is this/that/it | so/and/ok/hello/hi whats this/that/it | what is/whats this page/site/website/desk/thing/place/all/here | what is/whats all this/that | what is/whats this all about | what is/whats this for/about | what can/do you do",
  privacy: `who … see/sees/read/reads/get/gets/know/knows/has my/this/that/what/the … | who can see/read | where do/does/will/is/are my/this/that/what/it … go/sent/stored/kept/saved | is/are/stay/stays this/that/it/my/what … private/confidential/anonymous/secret
    safe with you | do you keep/store/save/share/sell/record | what do/does/will you/it/this do/happens/happen with/to what/my/this | what happens to/with what/my/this | privacy | tell my/the family/doctor/surgeon/hospital | who else sees/reads/knows`,
  lasts: `how long ~ knee/knees/hip/hips/joint/joints/one/replacement/replacements/implant/implants/prosthesis last/hold | how long ~ knee/hip/joint replacement/replacements/joint/joints/implant/implants last/hold
    how long do/does/will/would knee/hip/joint replacements/implants last | how long do/does/will/would a/an/the/my/your/these/most artificial/replacement/metal/partial/total/knee/hip knee/hip/joint/one/replacement/implant last
    how long do/does/will/would artificial/replacement/metal knees/hips/joints last | how many years ~ knee/hip/joint/one/replacement/implant last | how many years do/does/will/would knee/hip/joint replacements/implants last
    knee/knees/hip/hips/joint/joints/replacement/replacements/implant/implants/it/they wear/wears/wearing out | lifespan | life span`,
  elsewhere: `cataract/cataracts/shoulder/shoulders/elbow/elbows/ankle/ankles/wrist/wrists/hernia/hernias/gallbladder/gallstones/appendix/tonsils/hysterectomy/prostate/pacemaker/bypass/spine/spinal/bunion/bunions
    heart/back/neck/foot/hand/eye/brain/lung/kidney/bowel/breast/stomach surgery/operation/op | surgery/operation on/to my/the/her/his/their heart/back/neck/foot/feet/hand/hands/eye/eyes/brain/lung/kidney/bowel/breast/stomach`,
  helloAlone: "hello/hi/hey/hiya/hallo | hello/hi/hey there/again/all/everyone | good morning/afternoon/evening/day | hello/hi/hey good morning/afternoon/evening | how are you | how are you today/doing | hello/hi/hey how are you | hello/hi/hey how are you today/doing",
  thanksAlone: `thanks/cheers | thank you | many thanks | thanks a lot | thanks so/very much | thank you so/very much | thanks for this/that/everything | thank you for this/that/everything
    thank you for your/the/this/that/all help/answer/answers/time/information | thank you so/very much for your/the/this/that/all help/answer/answers/time/information | thanks for your/the/this/that/all help/answer/answers/time/information
    ok/okay/great/lovely/perfect/brilliant/good/wonderful thanks | ok/okay/great/lovely/perfect/brilliant/good/wonderful thank you | no thanks | no thank you | thanks/cheers bye/goodbye | thank you bye/goodbye`,
};
