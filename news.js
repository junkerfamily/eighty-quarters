// All the made-up news. Add your own lines: keep the same shape.
// fx runs from -3 (hurts) to +3 (helps): jobs, prices, mood, calm, growth, and poor / middle / upper for one class's happiness.
// {c} is the country ("the United States"), {C} the same with a capital. `when` decides if a headline can appear:
// s = the country (s.D AI use 0-1, s.U unemployment, s.U0 at start, s.dials, s.H happiness, s.pol, s.econ, s.lend), w = the world (w.F AI ability 0-1, w.t quarter).
(function (root) {
  const up = s => s.U - s.U0;
  root.HEADLINES = [
    // ---- helps
    ["Nurses in {c} get an hour a day back as AI takes over the paperwork", {mood:1,middle:1}, s=>s.D>.2],
    ["Tutoring app lifts reading scores in {c}'s poorest schools", {poor:2}, s=>s.dials.services>0],
    ["Hiring picks up in {c} as small firms find work big ones missed", {jobs:2}, s=>s.dials.startups>0],
    ["Food prices ease in {c} after farms cut waste by a fifth", {prices:2,poor:1}, s=>s.D>.22],
    ["Early cancer checks reach every clinic in {c}", {mood:2}, s=>s.D>.35&&s.dials.services>0],
    ["{C} sees its busiest year for new repair and care businesses", {jobs:1,growth:1}, s=>s.D>.25],
    ["Retrained warehouse crews now run the robots that replaced them", {jobs:2,poor:1}, s=>s.dials.retrain>1],
    ["Power bills fall in {c} for a third straight quarter", {prices:2}, s=>s.dials.living>0],
    ["Unions and employers in {c} sign a no-surprise-layoffs pact", {calm:2,jobs:1}, s=>s.pol>35],
    ["First AI dividend lands in bank accounts across {c}", {poor:2,middle:1}, s=>s.dials.dividend>0],
    ["Parents in {c} say Fridays off changed family life", {mood:2}, s=>s.dials.week>0],
    ["{C} clears its court backlog with AI clerks and human judges", {calm:2}, s=>s.D>.3],
    ["Wages rise faster than prices in {c}", {middle:2}, s=>up(s)<1.5],
    ["Volunteering hits a record high in {c}", {mood:1,calm:1}, s=>s.H>s.H0],
    ["Bus routes redrawn by AI cut commutes in {c}", {mood:1}, s=>s.D>.2],
    ["Local news returns: 200 town papers relaunch in {c}", {calm:2}, s=>s.D>.25],
    ["Builders in {c} finish homes in half the usual time", {prices:1,jobs:1}, s=>s.dials.living>0||s.D>.5],
    ["Exports of AI-designed goods jump in {c}", {growth:2}, s=>s.D>.3],
    ["Older workers in {c} are the surprise stars of AI training", {jobs:1,mood:1}, s=>s.dials.retrain>0],
    ["{C}'s farmers get free weather and soil forecasts by phone", {poor:1,prices:1}, null],
    ["Fewer sick days as AI spots burnout early in {c}", {middle:1,mood:1}, s=>s.D>.3],
    ["Crowds fill parks as {c} tries a national day offline", {mood:2}, s=>s.D>.35],
    ["Trust in government ticks up in {c}", {calm:2}, s=>s.pol<42],
    ["Community colleges in {c} triple their evening classes", {jobs:1,poor:1}, s=>s.dials.retrain>0],
    ["Mortgage costs slide as lenders cut rates in {c}", {middle:2}, (s,w)=>s.lend<s.lend0-.4],
    ["Craft and live music boom: people in {c} pay more for human-made", {jobs:1,mood:1}, s=>s.D>.4],
    // ---- hurts
    ["Call centers close in {c} as AI answers the phones", {jobs:-2,middle:-1}, s=>s.D>.18&&s.D<.55],
    ["New graduates in {c} struggle to land a first job", {jobs:-1,middle:-1}, s=>s.dials.retrain<2],
    ["Deepfake of a minister sparks panic in {c}", {calm:-2}, null],
    ["Rents jump in {c}'s biggest cities", {prices:-2,poor:-1}, s=>s.dials.living<2],
    ["Hospital AI in {c} pulled after wrong diagnoses", {mood:-2}, s=>s.D>.25&&s.dials.pace>1],
    ["Truck drivers block highways in {c} over self-driving rigs", {calm:-2,jobs:-1}, s=>s.D>.35],
    ["Report: top 1% in {c} took most of last year's AI gains", {calm:-2,poor:-1}, s=>s.dials.dividend<2],
    ["Benefits system in {c} wrongly cuts off thousands", {poor:-2}, s=>s.D>.25],
    ["Back-to-back outages show how much {c} leans on AI", {growth:-2,mood:-1}, s=>s.D>.4],
    ["Families in {c} say they are cutting back on meals out", {growth:-1,mood:-1}, s=>s.econ>s.econ0+5],
    ["Strikes spread across {c} as layoffs mount", {calm:-3,growth:-1}, s=>up(s)>3],
    ["Retail chains in {c} shut stores with no cashiers left to cut", {jobs:-2}, s=>s.D>.4],
    ["Scam calls using cloned voices double in {c}", {mood:-1,calm:-1}, null],
    ["Loneliness is rising among people who work with bots, {c} study finds", {mood:-2}, s=>s.D>.4&&s.dials.week<2],
    ["Data center plans split towns in {c} over water and power", {prices:-1,calm:-1}, s=>s.D<.6],
    ["Accountants and paralegals are the new unemployed in {c}", {jobs:-2,middle:-1}, s=>s.D>.3],
    ["Lenders raise rates in {c}; buyers pull out", {middle:-2}, s=>s.lend>s.lend0+.4],
    ["Credit agencies warn {c} about rising debt", {growth:-1,calm:-1}, s=>s.debt>s.debt0+20],
    ["Rival parties in {c} both promise to ban workplace AI", {calm:-2,growth:-1}, s=>s.pol>55],
    ["Tens of thousands march in {c}: 'Retrain us or retire us'", {calm:-3}, s=>s.pol>60],
    ["Small towns in {c} lose their last bank branch", {poor:-1,mood:-1}, s=>s.D>.25],
    ["AI hiring tools in {c} found to screen out older people", {jobs:-1,calm:-1}, null]
  ];
  // Ready-made headlines for the "Pick or write a headline" box: [text, what it affects, -3 to +3, "world" if it hits everyone]
  root.IDEAS = [
    // ---- good news
    ["Hotel chain in {c} swaps its check-in robots for people, and bookings soar", "jobs", 2],
    ["Wind farms in {c} can't hire climbers fast enough", "jobs", 1],
    ["Law in {c} gives laid-off workers first pick of new jobs", "jobs", 2],
    ["Robot repair becomes the most wanted trade on Earth", "jobs", 3, "world"],
    ["Grocery bills in {c} drop to a ten-year low", "prices", 2],
    ["Neighbors in {c} share one robot builder and halve their repair bills", "prices", 1],
    ["Cheap home batteries end the winter power bill in {c}", "prices", 3],
    ["Drug prices tumble as AI labs give away their recipes", "prices", 2, "world"],
    ["Town choir beats robot choir in {c}'s national final", "mood", 1],
    ["Grandparents in {c} set up a phone line for lonely teenagers", "mood", 2],
    ["{C} wins the World Cup with a coach who refused AI", "mood", 3],
    ["Whale song translated: they mostly talk about their children", "mood", 2, "world"],
    ["Rival leaders in {c} share a stage, and a joke", "calm", 1],
    ["Citizens' jury writes {c}'s AI law, and all parties back it", "calm", 3],
    ["Every government AI decision in {c} now comes with a human to call", "calm", 2],
    ["Teenager in {c} builds a crop robot for the price of a bicycle", "growth", 2],
    ["Three friends in {c} run a worldwide company from a garage", "growth", 1],
    ["Old factory town in {c} becomes a robot-making capital", "growth", 3],
    ["Free dental vans reach every village in {c}", "poor", 2],
    ["Supermarkets in {c} give unsold food away by noon each day", "poor", 1],
    ["Landmark fund hands {c}'s poorest families shares in AI firms", "poor", 3],
    ["Childcare in {c} now costs less than a phone plan", "middle", 3],
    ["AI tax helper finds missed refunds for millions in {c}", "middle", 2],
    ["First-time buyers in {c} outnumber landlords again", "middle", 2],
    ["Space hotel opens, and the waiting list is all millionaires", "upper", 1, "world"],
    ["Investors in {c} cheer as a quiet year beats every forecast", "upper", 2],
    // ---- bad news
    ["Last human radio host in {c} signs off", "jobs", -1],
    ["Biggest employer in {c} now has more robots than people", "jobs", -2],
    ["Software firm in {c} lays off all its staff by group text", "jobs", -2],
    ["Robot crews build a bridge overnight, and builders ask what's next", "jobs", -3, "world"],
    ["Coffee hits the price of wine in {c}", "prices", -1],
    ["Store AIs in {c} caught raising prices together", "prices", -3],
    ["Insurers in {c} double premiums after an AI rereads the fine print", "prices", -2],
    ["{C}'s favorite singer turns out to be software", "mood", -1],
    ["Half of teenagers in {c} say their best friend is a bot", "mood", -2],
    ["Great blackout: one bad update turns off phones for three days", "mood", -3, "world"],
    ["Candidate in {c} sends an AI double to the debate, and nobody notices", "calm", -2],
    ["Lawmakers in {c} admit a chatbot wrote the budget", "calm", -1],
    ["Fake election results fool {c} for a whole day", "calm", -3],
    ["AI trading bug wipes out a week of business in {c}", "growth", -2],
    ["{C}'s star AI company moves its head office abroad", "growth", -1],
    ["Solar storm knocks out data centers around the globe", "growth", -3, "world"],
    ["Food banks in {c} run out by Tuesday", "poor", -2],
    ["Cash is no longer accepted on buses in {c}", "poor", -1],
    ["Landlord AIs in {c} evict thousands in one night", "poor", -3],
    ["Office workers in {c} find out they trained their replacements", "middle", -2],
    ["College savings in {c} shrink as fees climb again", "middle", -1],
    ["Yacht sales sink as {c} taxes robot profits", "upper", -1],
    ["Art market crashes after perfect AI copies flood auctions", "upper", -2, "world"]
  ];
  root.WORLD_NEWS = [
    ["New AI models plan and finish week-long projects on their own", {growth:2,jobs:-1}, w=>w.F>.25&&w.F<.6],
    ["Chip shortage eases and computing costs halve", {growth:2,prices:1}, null],
    ["Lab-grown enzymes cut the cost of clean water", {poor:2}, w=>w.F>.4],
    ["AI-found malaria drug passes its final trial", {poor:2,mood:1}, w=>w.F>.35],
    ["Nations agree on shared safety tests for powerful AI", {calm:2,mood:1}, null],
    ["Global free course library opens in 90 languages", {jobs:1,poor:1}, null],
    ["Battery breakthrough makes night-time solar the cheapest power", {prices:3}, w=>w.F>.4],
    ["Blood test finds dementia ten years early", {mood:2}, w=>w.F>.45],
    ["Household robots drop below the price of a small car", {jobs:-2,upper:1,growth:1}, w=>w.F>.55],
    ["Trade routes reopen and shipping costs tumble", {prices:2,growth:1}, null],
    ["Fusion plant powers a city for a full year", {prices:2,mood:2}, w=>w.F>.75],
    ["Record harvest fills grain stores worldwide", {prices:2,poor:1}, null],
    ["Tariff fight raises prices on electronics", {prices:-2,growth:-1}, null],
    ["Markets tumble as investors question AI profits", {growth:-3,upper:-2,jobs:-1}, w=>w.F<.7],
    ["Cyberattack freezes payments in dozens of countries", {growth:-2,calm:-1}, null],
    ["Drought pushes up food prices around the world", {prices:-3,poor:-1}, null],
    ["Global banks trim back-office staff by a third", {jobs:-2,middle:-1}, w=>w.F>.28],
    ["Rogue AI agent drains accounts before being shut down", {mood:-2,calm:-2}, w=>w.F>.4],
    ["Oil spikes after a shipping lane closes", {prices:-3}, null],
    ["Flu wave strains hospitals on four continents", {mood:-2,growth:-1}, null],
    ["Talks on AI rules break down", {calm:-1,mood:-1}, null],
    ["Heat records fall on every continent", {mood:-1,prices:-1}, null]
  ];
  // Company updates. {n} is people, {k} a count, {co} an invented company.
  root.COMPANY = {
    cut: [
      ["{co} cuts {n} office jobs and hands billing to AI","Offices"],["{co} merges three support teams; {n} people leave","Offices"],["{co} halves its claims desk, losing {n} jobs","Finance"],
      ["{co} closes branches and lets {n} staff go","Finance"],["{co} automates two warehouses; {n} jobs end","Shipping"],["{co} drops night crews as robots take the late shift; {n} go","Shipping"],
      ["{co} removes checkouts and {n} cashiers","Shops"],["{co} runs its plant with the lights off; {n} laid off","Factories"],["{co} stops hiring junior coders and cuts {n}","Software"],
      ["{co} replaces its ad studio with AI; {n} jobs lost","Media"],["{co} trims {n} drivers as self-driving routes grow","Transport"],["{co} cuts {n} clerks after an AI records system goes live","Health"]
    ],
    gain: [
      ["{co} ships twice the orders with the same crew","Shipping"],["{co} says AI design cut a year off its new engine","Factories"],["{co} doctors see a third more patients a day","Health"],
      ["{co} loses 40% less food between farm and shelf","Farming"],["{co} settles claims in minutes, not weeks","Finance"],["{co} halves the power its furnaces use","Energy"],
      ["{co} teachers spend twice as long with pupils","Education"],["{co} repairs rail lines before they fail","Transport"]
    ],
    product: [
      ["{co} launches a $90 hearing aid that translates","Health"],["{co} sells a farm robot by the hour","Farming"],["{co} opens a pocket tutor for trade skills","Education"],
      ["{co} offers home batteries with no money down","Energy"],["{co} unveils a lift-assist suit for care workers","Health"],["{co} releases a legal helper for renters","Offices"],
      ["{co} brings self-driving minibuses to small towns","Transport"],["{co} prints houses' walls in a day","Building"],["{co} debuts a kitchen robot that actually cleans up","Home"],
      ["{co} starts same-day custom shoes","Shops"]
    ],
    spawn: [
      ["{k} laid-off engineers found {co}, and it is hiring {n}","New company"],["Two nurses start {co}; {n} jobs follow","New company"],["{co} opens to check AI's work, and needs {n} people","New company"],
      ["{co} trains robot fixers and takes on {n}","New company"],["Former bank clerks launch {co}, a money coach, with {n} jobs","New company"],["{co} turns an empty mall into workshops; {n} hired","New company"],
      ["{co} pays {n} people to teach AI local know-how","New company"],["{co} pairs older people with paid companions; {n} hired","New company"]
    ]
  };
  root.CO_NAMES = { a:["Norvane","Halbrick","Quillmoor","Tessaline","Ombrelle","Dravik","Pellworth","Zephrine","Corvanta","Lumefield","Brackwell","Ostrava Lane","Kitewell","Marrowby","Silverfen","Undertow","Vantorre","Wexcombe","Yarrowgate","Fennimark","Ironlark","Juniper Nine","Copperline","Bluehollow"],
    b:["Group","Works","& Co","Systems","Partners","Labs","Collective","Holdings","Supply","Union"] };

  // Decisions that land on your desk. Each option: label, what happens, fx now, and optionally
  // keep (fx repeated for that many quarters), goodwill, debt (points of GDP), dial (changes a dial for free).
  root.DILEMMAS = [
    { id:"factory", when:(s)=>s.D>.2, title:"A carmaker wants to automate its biggest plant", text:"It will close the plant for good if you block it. The town has few other employers.", options:[
      ["Let it go ahead","Output jumps, and the town takes the hit.",{growth:2,jobs:-2,poor:-1}],
      ["Approve it, with two years of paid retraining","Slower and costs public money, but people move on.",{growth:1},{keep:4,kfx:{jobs:1},debt:.8}],
      ["Block it","Jobs are safe for now. The plant may not be.",{calm:1,poor:1,growth:-2}]]},
    { id:"grads", when:(s)=>s.D>.18, title:"Graduates can't find a first job", text:"Entry-level work is what AI does best. A whole year group is stuck at home.", options:[
      ["Pay firms to take apprentices","Costs money. Opens the bottom rung again.",{jobs:2,middle:1},{debt:.7}],
      ["Create a paid national service year","They teach, build and care. Popular with parents.",{mood:1,calm:1},{keep:3,kfx:{jobs:.6},debt:1}],
      ["Let the market sort it out","Free, and it might.",{middle:-2,calm:-1}]]},
    { id:"data", when:(s)=>s.D>.2, title:"An AI firm offers to buy your health records", text:"Names removed, it says. The money would be large and the research could be real.", options:[
      ["Sell access","Cash now. Some people will never forgive it.",{calm:-3},{debt:-2.5}],
      ["Share it through a public trust","Less money, better medicine, slower.",{mood:1},{keep:6,kfx:{mood:.5},goodwill:-.5}],
      ["Refuse","People approve. Nothing else changes.",{calm:1}]]},
    { id:"windfall", when:(s)=>s.D>.35, title:"AI profits bring in a surprise tax windfall", text:"The treasury has more than it planned for. Everyone has ideas.", options:[
      ["Send every adult a check","Instantly popular. Prices may notice.",{poor:2,middle:1,calm:1,prices:-1}],
      ["Pay down debt","Nobody cheers, but borrowing gets cheaper.",{},{debt:-4}],
      ["Start a national AI fund","It pays back over years.",{upper:1},{keep:8,kfx:{growth:.6,poor:.3}}]]},
    { id:"taxi", when:(s)=>s.D>.3, title:"Self-driving cabs are ready for every city", text:"They are safer than people. They would also end driving as a first job for new arrivals.", options:[
      ["Open the roads everywhere","Cheaper rides, fewer crashes, fewer jobs.",{prices:2,mood:1,jobs:-2,poor:-1}],
      ["Give drivers the first licenses","Drivers own the cars that replace them.",{poor:2,calm:1},{goodwill:-1}],
      ["Wait five years","Drivers relax. Visitors think you are behind.",{calm:1,growth:-1}]]},
    { id:"school", when:()=>true, title:"Schools ask: AI in every classroom?", text:"Trial pupils learned faster. Their teachers are worried about what else they learned.", options:[
      ["Yes, with more teachers, not fewer","The expensive answer.",{mood:1},{keep:8,kfx:{poor:.4,middle:.3},debt:1.2}],
      ["Yes, and save on staff","Budget relief now.",{middle:-1,jobs:-1,calm:-1},{debt:-1.5}],
      ["Keep it out of primary schools","Parents are split down the middle.",{mood:.5}]]},
    { id:"safety", when:(s,w)=>w.F>.3, title:"Scientists ask for a pause on the newest AI", text:"They can't explain some of what it does. Rivals say they will not pause.", options:[
      ["Pause for safety checks","Slower for now. People sleep better.",{calm:2,mood:1,growth:-2},{dial:["pace",-1]}],
      ["Carry on, but publish every test","A middle way that takes political effort.",{calm:1},{goodwill:-1}],
      ["Full speed","Growth now, and a bet on being lucky.",{growth:2,calm:-2},{dial:["pace",1]}]]},
    { id:"bank", when:(s)=>s.econ>45, title:"A regional bank is about to fail", text:"It lent heavily to office towers that are now half empty.", options:[
      ["Rescue it","Savers are safe. Taxpayers are not amused.",{calm:-1,growth:1},{debt:3}],
      ["Protect savers, let the bank go","Painful for a season, then over.",{growth:-2,middle:-1}],
      ["Do nothing","The word 'contagion' starts trending.",{growth:-3,middle:-2,calm:-1}]]},
    { id:"union", when:(s)=>s.D>.25, title:"Unions want a vote on every AI rollout", text:"Workers would get a real say. Firms say it would slow them to a crawl.", options:[
      ["Give workers a seat on the board","Slower change, much less anger.",{calm:3,middle:1,growth:-1}],
      ["Require 90 days' notice only","A small, solid step.",{calm:1,jobs:1}],
      ["Side with the firms","Change speeds up. So do the protests.",{growth:2,calm:-3}]]},
    { id:"care", when:(s)=>s.D>.4, title:"Robots are ready to work in care homes", text:"Staff are short everywhere. Residents were asked: half said yes, half said 'not instead of Maria'.", options:[
      ["Robots lift, people care","Staff stay and the work gets lighter.",{mood:2,jobs:1},{debt:.8}],
      ["Replace staff where we can","Cheaper care, quieter halls.",{prices:1,jobs:-2,mood:-2},{debt:-1}],
      ["Pay family carers instead","Very popular, not cheap.",{poor:2,middle:1},{debt:1.8}]]},
    { id:"brain", when:(s)=>s.H<s.H0+.5, title:"Your best young people are leaving", text:"A richer country is offering them visas, labs and a signing bonus.", options:[
      ["Match the offers","Costly, and the neighbours notice who got them.",{growth:2,upper:1,poor:-1},{debt:.8}],
      ["Build labs in three forgotten towns","Slow, hopeful, and good for the towns.",{},{keep:6,kfx:{growth:.5,jobs:.5},debt:1}],
      ["Wish them well","Some will come back.",{growth:-1,mood:-.5}]]},
    { id:"water", when:(s)=>s.D>.22, title:"A giant data center wants your river", text:"It brings tax money and few jobs. Farmers downstream are already on rations.", options:[
      ["Approve it","The money is good. The river is not.",{growth:2,poor:-1,calm:-1},{debt:-1}],
      ["Approve it only with its own clean power and recycled water","They grumble, then agree.",{growth:1,prices:1},{goodwill:-1}],
      ["Turn it down","It opens across the border.",{calm:1,growth:-1}]]},
    { id:"vote", when:(s)=>s.pol>50, title:"Deepfakes flood the election", text:"Nobody is sure which speeches were real. The result is close.", options:[
      ["Run the vote again","Slow and dull, and the right people complain.",{calm:2,growth:-1},{goodwill:-1}],
      ["Label all AI video by law","Helps next time.",{calm:1},{keep:4,kfx:{calm:.5}}],
      ["Accept the result","Half the country does not.",{calm:-3,mood:-1}]]},
    { id:"share", when:(s,w)=>w.F>.45, title:"Poorer nations ask for your AI medicine tools", text:"Giving them away would save lives. Your own firms want to sell them.", options:[
      ["Give them away","Your people are proud, your drug makers are not.",{mood:2,upper:-1,growth:-1},{world:{poor:1,mood:.5}}],
      ["Sell them at cost","A fair deal all round.",{growth:.5,mood:.5},{world:{poor:.5}}],
      ["Full price","Profitable. It makes headlines.",{growth:2,mood:-1,calm:-1}]]},
    { id:"art", when:(s)=>s.D>.3, title:"Artists sue: AI learned from their work", text:"The court wants to know where the government stands.", options:[
      ["Artists get a cut of every sale","Culture cheers. Software firms sigh.",{mood:1,middle:1,growth:-1}],
      ["Set up a public arts fund","Simple and modest.",{mood:1},{debt:.4}],
      ["Side with the AI firms","Cheap films, sour mood.",{growth:1,mood:-1}]]},
    { id:"hours", when:(s)=>s.D>.45, title:"A million people ask for a four-day week", text:"AI now does a day's worth of the average job. The question is who gets that day.", options:[
      ["Give people the day","The week gets shorter for everyone.",{mood:2,growth:-1},{dial:["week",1]}],
      ["Split it: half time, half pay rise","Nobody is thrilled. Everybody gains.",{middle:1,poor:1}],
      ["Leave it to each firm","The good employers do it. The rest don't.",{upper:1,poor:-1}]]}
  ];
})(typeof window !== "undefined" ? window : globalThis);
