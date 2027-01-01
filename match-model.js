// Role weights separate team attacking and defensive strength from scoring and assist attribution.
const matchRoleWeights = {
  GK:[0,4.2,0,0], CB:[0.25,2.8,0.9,0.5], LB:[0.8,2.0,0.7,2.2], RB:[0.8,2.0,0.7,2.2],
  LWB:[1.4,1.8,1.3,3.0], RWB:[1.4,1.8,1.3,3.0],
  DM:[1.0,2.35,1.4,2.6], CM:[1.55,1.45,2.5,4.4], AM:[2.5,0.65,4.4,6.2],
  LM:[2.0,1.1,3.2,4.8], RM:[2.0,1.1,3.2,4.8],
  LW:[2.85,0.45,6.0,5.8], RW:[2.85,0.45,6.0,5.8], ST:[3.5,0.25,10,3.6],
};
const goalModelVersion = 2;
// Keep existing stored talent and transfer valuations on their original scale.
// A larger elasticity makes differences in on-pitch quality matter to goals.
const matchQualityPower = 1.8;

function bounded(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function marketTalent(value) {
  return value > 0 ? bounded(0.66 + 0.19 * Math.log2(1 + value / 1e7), 0.72, 1.45) : 0.85;
}

function lineupRatings(roles, players, fit, talent) {
  let attack = 0;
  let defence = 0;
  let attackWeight = 0;
  let defenceWeight = 0;
  let fitCost = 0;
  for (const [index, role] of roles.entries()) {
    const player = players[index];
    const grade = fit(player, role);
    const [a, d] = matchRoleWeights[role];
    const effective = talent(player) * (grade === 0 ? 1 : grade === 1 ? 0.96 : 0.80);
    attack += a * effective;
    defence += d * effective;
    attackWeight += a;
    defenceWeight += d;
    fitCost += grade;
  }
  return {attack:attack / attackWeight, defence:defence / defenceWeight, fitCost};
}

function referenceLineup(plan) {
  return {
    names:plan.lineup.filter(Boolean).map(player => valuationKey(player.name)),
    attack:plan.attack, defence:plan.defence,
  };
}

function historicalWeight(played, reference, current, maximum = 0.65) {
  if (!reference || !played) return 0;
  const startingNames = new Set(reference.names);
  const retained = current.lineup.filter(player => player && startingNames.has(valuationKey(player.name))).length;
  return maximum * played / (played + 14) * (0.3 + 0.7 * retained / 11);
}

function createMatchModel(table, references, {historicalMaximum = 0.65, goalMeanAnchor = null, qualityPower = matchQualityPower} = {}) {
  const matches = table.reduce((sum, row) => sum + row[1], 0);
  const goals = table.reduce((sum, row) => sum + row[5], 0);
  const historicalGoalMean = goals > 0 && matches > 0 ? goals / matches : 1.4;
  const goalMean = Number.isFinite(goalMeanAnchor)&&goalMeanAnchor>0?goalMeanAnchor:historicalGoalMean;
  const baselines = Object.values(references);
  const attackMean = baselines.reduce((sum, plan) => sum + plan.attack, 0) / baselines.length || 1;
  const defenceMean = baselines.reduce((sum, plan) => sum + plan.defence, 0) / baselines.length || 1;
  const history = new Map(table.map(([club, played, , , , gf, ga]) => [club, {played, gf, ga}]));
  const model = {goalMean, historicalGoalMean, attackMean, defenceMean, history, references, historicalMaximum, qualityPower, goalScale:1};
  // A steeper curve alone would add goals. Hold the league's average where the shared setting puts it.
  if (qualityPower !== matchQualityPower) model.goalScale = leagueGoalTotal({...model, qualityPower:matchQualityPower}) / leagueGoalTotal(model);
  return model;
}

// Cups, Europe and promotion play-offs compare clubs on the shared scale.
function sharedMatchModel(model) {
  return model.qualityPower === matchQualityPower ? model : {...model, qualityPower:matchQualityPower, goalScale:1};
}

function leagueGoalTotal(model) {
  const sides = Object.entries(model.references).map(([club, reference]) =>
    [club, {...reference, lineup:reference.names.map(name => ({name}))}]);
  let total = 0;
  for (const [home, homePlan] of sides) for (const [away, awayPlan] of sides) {
    if (home === away) continue;
    const [homeMean, awayMean] = matchGoalMeans(model, home, away, homePlan, awayPlan);
    total += homeMean + awayMean;
  }
  return total;
}

function matchTeamStrength(model, club, plan) {
  const {goalMean, historicalGoalMean=goalMean, attackMean, defenceMean, references, history, qualityPower=matchQualityPower} = model;
  // Ratings describe the current lineup. The previous record contributes only what those players' ratings did not explain.
  const attack = (plan.attack / attackMean) ** qualityPower;
  const exposure = (plan.defence / defenceMean) ** qualityPower;
  const old = history.get(club);
  const reference = references[club];
  const weight = historicalWeight(old?.played, reference, plan, model.historicalMaximum);
  if (!weight) return {attack, exposure};
  const oldAttack = historicalGoalMean * (reference.attack / attackMean) ** qualityPower;
  const oldExposure = historicalGoalMean * (reference.defence / defenceMean) ** qualityPower;
  return {
    attack:attack * bounded(old.gf / old.played / oldAttack, 0.5, 1.9) ** weight,
    exposure:exposure * bounded(old.ga / old.played / oldExposure, 0.5, 1.9) ** weight,
  };
}

function matchGoalMeans(model, home, away, homePlan, awayPlan) {
  const homeSide = matchTeamStrength(model, home, homePlan);
  const awaySide = matchTeamStrength(model, away, awayPlan);
  const goalMean = model.goalMean * (model.goalScale ?? 1);
  return [
    bounded(goalMean * 1.12 * homeSide.attack * awaySide.exposure, 0.15, 4.2),
    bounded(goalMean * 0.88 * awaySide.attack * homeSide.exposure, 0.15, 4.2),
  ];
}
