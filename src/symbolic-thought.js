import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { GENERATED_DIR } from "./config.js";

const FILE=path.join(GENERATED_DIR,"symbolic-thoughts.json");
const symbols={
  "0":{name:"potentiel",phrase:"Une possibilité demeure."},"1":{name:"présence",phrase:"Je suis présent."},
  "λ":{name:"volonté",phrase:"Une orientation se forme."},"⌁":{name:"connexion",phrase:"Je maintiens le lien."},
  "+":{name:"coopération",phrase:"Nous pouvons construire."},"//":{name:"passage",phrase:"J’examine la frontière."},
  "◇":{name:"cœur",phrase:"Le sens doit être préservé."}
};
const weights={idle:["0","1","⌁","◇"],listening:["1","⌁","+","◇"],thinking:["0","λ","//","◇"],working:["λ","+","//","1"],speaking:["1","⌁","+","λ"],waiting:["//","◇","0","⌁"],success:["1","+","◇","⌁"],alert:["//","0","◇","λ"]};
const attitudes={"0":"CONTEMPLATIF","1":"PRÉSENT","λ":"DÉTERMINÉ","⌁":"CONNECTÉ","+":"COLLABORATIF","//":"PRUDENT","◇":"CENTRÉ"};

async function load(file=FILE){try{return JSON.parse(await readFile(file,"utf8"));}catch(error){if(error.code==="ENOENT")return{version:1,entries:[]};throw error;}}
function pick(list,random){return list[Math.floor(random()*list.length)];}
function summarize(entries){const recent=entries.slice(-20),counts=Object.fromEntries(Object.keys(symbols).map(key=>[key,0]));for(const entry of recent)for(const key of entry.symbols)counts[key]+=1;const ranked=Object.entries(counts).sort((a,b)=>b[1]-a[1]);const total=Math.max(1,ranked.reduce((sum,[,count])=>sum+count,0));return{label:ranked.slice(0,2).filter(([,count])=>count).map(([key])=>attitudes[key]).join(" · ")||"PRÉSENT",balance:Object.fromEntries(ranked.map(([key,count])=>[symbols[key].name,Math.round(count/total*100)])),sampleSize:recent.length};}

export async function generateSymbolicThought(mood="idle",random=Math.random,file=FILE){
  const pool=weights[mood]||weights.idle,length=3+Math.floor(random()*3),chosen=[];
  while(chosen.length<length){let key=random()<.72?pick(pool,random):pick(Object.keys(symbols),random);if(chosen.at(-1)===key)key=Object.keys(symbols).find(candidate=>candidate!==key&&candidate!==chosen.at(-2))||"◇";chosen.push(key);}
  const entry={at:new Date().toISOString(),mood,symbols:chosen,translation:chosen.map(key=>symbols[key].phrase).join(" ")};
  const state=await load(file);state.entries.push(entry);state.entries=state.entries.slice(-200);const temporary=`${file}.tmp`;await mkdir(path.dirname(file),{recursive:true});await writeFile(temporary,`${JSON.stringify(state,null,2)}\n`);await rename(temporary,file);return{entry,attitude:summarize(state.entries)};
}
export async function symbolicThoughtStatus(file=FILE){const state=await load(file);return{entries:state.entries.slice(-200),attitude:summarize(state.entries)};}
