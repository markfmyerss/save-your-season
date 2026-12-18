// Local-only optional rating input. No remote requests or bundled external database.
function customRatingKey(id){return "pl-transfer-simulator:rating-draft:"+id;}
function ratingInputFold(value){return String(value??"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]/g,"");}
function customRatingPosition(value){const p=String(value??"").trim().toUpperCase();return ({GK:"GK",DEF:"DEF",CB:"DEF",LB:"DEF",RB:"DEF",LWB:"DEF",RWB:"DEF",MID:"MID",DM:"MID",CM:"MID",AM:"MID",LM:"MID",RM:"MID",FWD:"FWD",ST:"FWD",CF:"FWD",SS:"FWD",LW:"FWD",RW:"FWD"})[p]??null;}
function parseRatingCsv(text){
 const rows=[];let row=[],field="",quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){field+='"';i++;}else if(c==='"')quoted=false;else field+=c;}else if(c==='"'&&!field){quoted=true;}else if(c===','){row.push(field.trim());field="";}else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field.trim());if(row.some(Boolean))rows.push(row);row=[];field="";}else field+=c;}
 if(quoted)throw Error("Unclosed CSV quotation");row.push(field.trim());if(row.some(Boolean))rows.push(row);
 const header=rows.shift()?.map(v=>v.replace(/^\uFEFF/,""));if(!header||!['club','name','birthDate','position','overall'].every(k=>header.includes(k)))throw Error("Expected club,name,birthDate,position,overall columns");
 return rows.map(r=>Object.fromEntries(header.map((k,i)=>[k,r[i]])));
}
function validateCustomRatings(input){
 if(!Array.isArray(input)||!input.length||input.length>15000)throw Error("Use between 1 and 15,000 player ratings");
 const seen=new Set();return input.map((row,i)=>{
 const club=String(row?.club??"").trim(),name=String(row?.name??"").trim(),birthDate=String(row?.birthDate??""),position=customRatingPosition(row?.position),overall=Number(row?.overall);
 if(!ratingInputFold(club)||!ratingInputFold(name)||club.length>100||name.length>100||!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)||!Number.isFinite(Date.parse(birthDate))||new Date(birthDate+"T00:00:00Z").toISOString().slice(0,10)!==birthDate||!position||!Number.isInteger(overall)||overall<1||overall>99)throw Error("Invalid player rating in row "+(i+1));
 const key=[ratingInputFold(club),ratingInputFold(name),birthDate,position].join("|");if(seen.has(key))throw Error("Duplicate player rating in row "+(i+1));seen.add(key);
 return {club,name,birthDate,position,overall};
 });
}
function parseCustomRatingText(text){
 const clean=String(text??"").trim();if(!clean||clean.length>2_000_000)throw Error("Ratings file is empty or too large");
 const rows=/^[\[{]/.test(clean)?JSON.parse(clean):parseRatingCsv(clean);return validateCustomRatings(Array.isArray(rows)?rows:rows?.players);
}
