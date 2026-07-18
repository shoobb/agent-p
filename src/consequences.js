import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { GENERATED_DIR } from "./config.js";

const FILE=path.join(GENERATED_DIR,"consequences.jsonl");
const clean=(value,limit)=>String(value||"").replace(/\s+/g," ").trim().slice(0,limit);

export async function recordConsequence({source="ORION",intention="",anticipated=false,permissions=0,actions=[],result="",file=FILE}){
  const kinds=[...new Set(actions.map(String).filter(Boolean))];
  const entry={id:randomUUID(),at:new Date().toISOString(),source:clean(source,30),intention:clean(intention,500),anticipated:Boolean(anticipated),permissions:Number(permissions)||0,actions:kinds,result:clean(result,800),evaluation:"unknown"};
  await mkdir(path.dirname(file),{recursive:true});
  await appendFile(file,`${JSON.stringify(entry)}\n`,`utf8`);
  return entry;
}

export async function recentConsequences(limit=20,file=FILE){
  try{return(await readFile(file,"utf8")).trim().split("\n").filter(Boolean).slice(-limit).map(line=>JSON.parse(line)).reverse();}
  catch(error){if(error.code==="ENOENT")return[];throw error;}
}
