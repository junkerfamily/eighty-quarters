// Starting facts for each country. Edit freely: the simulation reads everything from here.
// Sources: World Bank (population and projections, GDP per person, unemployment, Gini), World Happiness Report
// (happiness, 2025 value via Our World in Data), IMF (AI Preparedness Index 2023, public debt 2026), BIS and
// central banks (policy rates, autumn 2026). Fields marked "est" are the author's estimates.
//   pop     millions in 2026, 2030, 2035, 2040, 2047 (projection)
//   giniAdj points added where the survey measures spending, which hides income gaps (est)
//   rate    central bank policy rate, %; spread: added to get a typical prime lending rate (est unless noted)
//   settle  where the policy rate drifts in calm times, %  (est)
//   trend   normal yearly growth in income per person, % (est)
//   net     how strong the safety net already is, 0-2 (est); lean: how its government tends to act when you don't lead it (est)
(function (root) {
  const c = (id, name, flag, cont, pop, gdp, h, u, gini, giniAdj, rate, spread, settle, debt, ready, trend, net, lean) =>
    ({ id, name, flag, cont, pop, gdp, h, u, gini, giniAdj, rate, spread, settle, debt, ready, trend, net, lean });
  root.COUNTRIES = [
    c("USA","United States","🇺🇸","North America",[343.38,349.39,356.27,362.55,370.16],90027,6.816,4.2,41.8,0,4.125,3.125,3.2,126.8,.771,1.5,1,"market"),
    c("CAN","Canada","🇨🇦","North America",[41.96,43.04,44.15,45.07,46.17],66746,6.741,6.9,31.5,0,2.5,2.2,2.7,115.6,.713,1.1,2,"balanced"),
    c("MEX","Mexico","🇲🇽","North America",[133.0,136.9,141.15,144.62,148.03],25868,6.972,2.7,42.6,0,6.25,2,5.5,62.1,.532,1.4,0,"balanced"),
    c("BRA","Brazil","🇧🇷","South America",[213.56,216.07,218.2,219.24,218.57],23433,6.634,6.0,50.3,0,13.75,5,8.5,97,.501,1.6,1,"social"),
    c("ARG","Argentina","🇦🇷","South America",[46.0,46.59,47.25,47.82,48.27],32587,6.43,7.1,42.4,0,29,5,10,69.3,.474,1.8,1,"market"),
    c("GBR","United Kingdom","🇬🇧","Europe",[69.83,71.06,72.31,73.36,74.57],64607,6.694,4.8,32.4,0,4,2,3.2,102,.731,1.1,1,"balanced"),
    c("DEU","Germany","🇩🇪","Europe",[83.28,82.45,81.39,80.14,78.3],75407,6.882,3.7,33.7,0,2.5,1.7,2.2,64.6,.753,1.0,2,"social"),
    c("FRA","France","🇫🇷","Europe",[68.8,69.04,69.24,69.45,69.68],63975,6.586,7.5,31.8,0,2.5,1.7,2.2,118.5,.698,1.0,2,"social"),
    c("RUS","Russia","🇷🇺","Europe",[143.29,142.11,140.39,138.89,137.79],49568,5.834,2.1,33,0,14,2,8,19.3,.559,1.2,1,"state"),
    c("CHN","China","🇨🇳","Asia",[1403.5,1388.26,1361.18,1328.68,1273.05],29333,6.074,4.6,36,10,3,0,2.5,104.4,.635,3.6,1,"state"),
    c("IND","India","🇮🇳","Asia",[1476.63,1525.14,1578.69,1622.58,1666.63],11748,4.536,4.2,23,12,5.25,3,5.2,83.1,.493,5.0,0,"balanced"),
    c("JPN","Japan","🇯🇵","Asia",[122.59,119.27,115.23,111.65,107.06],55422,6.13,2.5,32.3,0,1.25,1.375,1.5,199.4,.733,1.0,1,"balanced"),
    c("KOR","South Korea","🇰🇷","Asia",[51.58,51.04,50.06,48.57,45.8],63125,6.04,2.7,32.9,0,3,1.5,2.5,47.3,.727,1.7,1,"market"),
    c("IDN","Indonesia","🇮🇩","Asia",[287.89,295.88,304.57,311.8,318.86],17660,5.617,3.2,34.4,8,6,3,5,41.7,.516,3.8,0,"state"),
    c("SAU","Saudi Arabia","🇸🇦","Asia",[37.6,39.93,42.62,45.29,48.98],73784,6.817,3.0,46,0,4.5,2,3.5,35.4,.577,1.3,1,"state"),
    c("TUR","Türkiye","🇹🇷","Asia",[86.13,87.21,88.29,89.04,89.34],45288,5.3,8.5,43.7,0,36,4,12,22.5,.54,2.4,0,"state"),
    c("NGA","Nigeria","🇳🇬","Africa",[242.43,262.38,287.69,312.71,345.84],9532,4.788,3.1,33.9,8,23,-6,13,34.6,.336,1.6,0,"market"),
    c("ZAF","South Africa","🇿🇦","Africa",[65.45,68.16,71.23,74.04,77.72],15906,5.009,32.4,54.1,6,7.25,3.5,6.5,78,.497,1.0,1,"social"),
    c("EGY","Egypt","🇪🇬","Africa",[120.1,127.14,136.1,145.21,157.11],20204,3.862,6.8,28.5,8,20.5,2,10,84,.394,2.4,0,"state"),
    c("AUS","Australia","🇦🇺","Oceania",[27.85,28.76,29.81,30.83,32.31],71934,6.916,4.1,33.8,0,4.85,3,3.4,52.6,.727,1.1,2,"balanced")
  ];
  // Income bands, as multiples of the country's middle (median) income. 0.75 to 2 is the OECD's middle class.
  root.GROUPS = [
    { id:"P1", cls:"poor",   name:"Poor 1",   who:"Getting by day to day", lo:0,    hi:.4 },
    { id:"P2", cls:"poor",   name:"Poor 2",   who:"Low pay, no cushion",   lo:.4,   hi:.6 },
    { id:"P3", cls:"poor",   name:"Poor 3",   who:"One setback away",      lo:.6,   hi:.75 },
    { id:"M1", cls:"middle", name:"Middle 1", who:"Just made it",          lo:.75,  hi:1 },
    { id:"M2", cls:"middle", name:"Middle 2", who:"The typical household", lo:1,    hi:1.5 },
    { id:"M3", cls:"middle", name:"Middle 3", who:"Comfortable",           lo:1.5,  hi:2 },
    { id:"U1", cls:"upper",  name:"Upper 1",  who:"Well paid",             lo:2,    hi:3 },
    { id:"U2", cls:"upper",  name:"Upper 2",  who:"Wealthy",               lo:3,    hi:5 },
    { id:"U3", cls:"upper",  name:"Upper 3",  who:"Owns the companies",    lo:5,    hi:Infinity }
  ];
})(typeof window !== "undefined" ? window : globalThis);
