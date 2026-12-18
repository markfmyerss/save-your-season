// Show career-native player attributes, with no private comparison data.
function renderScoutingPanel(player,club){
  const host=document.querySelector("#career-skills-host");
  host.replaceChildren();
  if(player)renderCareerSkills(host,player,club);
  host.hidden=!host.childElementCount;
}
