// Rivalry strength is a gameplay classification, independent of division membership.
const majorTransferRivals=[
  ["Manchester United","Liverpool"],["Manchester United","Manchester City"],["Manchester United","Leeds United"],
  ["Arsenal","Tottenham Hotspur"],["Liverpool","Everton"],["Newcastle United","Sunderland"],["Brighton & Hove Albion","Crystal Palace"],
  ["FC Barcelona","Real Madrid"],["Real Madrid","Atlético de Madrid"],["FC Barcelona","RCD Espanyol Barcelona"],
  ["Sevilla FC","Real Betis Balompié"],["Athletic Bilbao","Real Sociedad"],["Celta de Vigo","Deportivo A Coruña"],
  ["AC Milan","Inter Milan"],["Juventus FC","Inter Milan"],["AS Roma","SS Lazio"],["FC Bayern Munich","Borussia Dortmund"],["Borussia Dortmund","FC Schalke 04"],["Paris Saint-Germain","Olympique Marseille"],
];
const regionalTransferRivals=[
  ["Arsenal","Chelsea"],["Chelsea","Tottenham Hotspur"],["Chelsea","Fulham"],["Chelsea","Brentford"],["Fulham","Brentford"],
  ["Real Madrid","Rayo Vallecano"],["Real Madrid","Getafe CF"],["Atlético de Madrid","Rayo Vallecano"],
  ["Atlético de Madrid","Getafe CF"],["Rayo Vallecano","Getafe CF"],["FC Barcelona","Girona"],["RCD Espanyol Barcelona","Girona"],
  ["Valencia CF","Villarreal CF"],["Valencia CF","Levante UD"],["Athletic Bilbao","CA Osasuna"],["Real Sociedad","CA Osasuna"],
  ["Athletic Bilbao","Deportivo Alavés"],["Real Sociedad","Deportivo Alavés"],
];
function transferRivalry(a,b){
  const match=pair=>a!==b&&pair.includes(a)&&pair.includes(b);
  return majorTransferRivals.some(match)?"major":regionalTransferRivals.some(match)?"regional":"none";
}
function rivalryOfferMultiplier(tier){return tier==="major"?.2:tier==="regional"?.6:1;}
function rivalryFitPenalty(tier){return tier==="major"?.12:tier==="regional"?.045:0;}

// Fees use integer pounds. Presets round to the nearest £1,000.
function transferOfferFee(marketValue, multiplier) {
  return Math.max(1000, Math.round(marketValue * multiplier / 1000) * 1000);
}

function sellerTerms({ marketValue, age, daysRemaining, playingShare, rivalry="none" }) {
  let ratio = 0.98;
  const reasons = [];
  const adjust = (amount, reason) => {
    ratio += amount;
    reasons.push(reason);
  };

  const star = marketValue >= 75000000;
  if (star) adjust(0.16, "The player is one of the club’s most valuable assets.");
  if (playingShare >= 0.65) adjust(star ? 0.09 : 0.07, "He plays regularly for the selling club.");
  if (playingShare != null && playingShare < 0.25) adjust(-0.10, "He has had limited league minutes.");
  if (age != null && age >= 30) adjust(-0.08, "The club is open to selling an older player.");
  if (daysRemaining != null && daysRemaining <= 210) {
    adjust(star ? -0.10 : -0.16, "His contract is due to end within about seven months.");
  } else if (daysRemaining != null && daysRemaining <= 390) {
    adjust(-0.07, "He has around a year left on his contract.");
  }
  const keyPlayer=star||playingShare>=.65;
  let premium=rivalry==="major"?(keyPlayer?.45:.28):rivalry==="regional"?(keyPlayer?.15:.12):0;
  if(daysRemaining!=null&&daysRemaining<=210)premium*=.45;
  else if(daysRemaining!=null&&daysRemaining<=390)premium*=.7;
  if(playingShare!=null&&playingShare<.25)premium*=.65;
  if(premium)reasons.unshift("The selling club is reluctant to strengthen a "+(rivalry==="major"?"major rival.":"regional rival."));
  const minimum = transferOfferFee(marketValue, Math.max(0.6, Math.min(1.3, ratio))*(1+premium));
  return {minimum,reasons,rivalry,premium,guarded:rivalry==="major"&&keyPlayer&&premium>=.3};
}

// Keep room between the opening counter and the seller's minimum.
function respondToTransferOffer(amount, minimum, counter = 0, bestOffer = 0, guarded=false) {
  if(guarded&&amount<minimum*.78)return {accepted:false,refused:true,counter:0,bestOffer:Math.max(bestOffer,amount)};
  if (!counter) {
    return amount >= minimum ? {accepted:true} : {
      accepted:false, counter:transferOfferFee(minimum, 1.06), bestOffer:amount,
    };
  }
  if (amount >= counter) return {accepted:true};
  const improvedOffer = amount > bestOffer && amount >= minimum * 0.90;
  const revisedCounter = improvedOffer
    ? Math.max(minimum, transferOfferFee(counter - 0.45 * (counter - amount), 1))
    : counter;
  if (improvedOffer && amount >= minimum && amount >= revisedCounter * 0.985) {
    return {accepted:true};
  }
  return {accepted:false, counter:revisedCounter, bestOffer:Math.max(bestOffer, amount)};
}
