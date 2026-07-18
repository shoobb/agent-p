import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const EXCLUDED=/(secret|recovery|récupération|2fa|token|password|credential)/i;
async function filesBelow(directory,base=directory){let entries;try{entries=await readdir(directory,{withFileTypes:true});}catch(error){if(error.code==="ENOENT")return[];throw error;}const files=[];for(const entry of entries){const absolute=path.join(directory,entry.name);if(EXCLUDED.test(entry.name))continue;if(entry.isDirectory())files.push(...await filesBelow(absolute,base));else if(entry.isFile())files.push({absolute,relative:path.relative(base,absolute)});}return files;}
async function hashFile(file){return createHash("sha256").update(await readFile(file)).digest("hex");}

export class ContinuityCore{
  constructor({memoryDirectory,manifestFile}){this.memoryDirectory=memoryDirectory;this.manifestFile=manifestFile;}
  async snapshot(){const files=await filesBelow(this.memoryDirectory);const entries={};for(const file of files.sort((a,b)=>a.relative.localeCompare(b.relative)))entries[file.relative]=await hashFile(file.absolute);const manifest={version:1,algorithm:"sha256",createdAt:new Date().toISOString(),root:"memory",entries};await mkdir(path.dirname(this.manifestFile),{recursive:true});const temporary=`${this.manifestFile}.tmp`;await writeFile(temporary,`${JSON.stringify(manifest,null,2)}\n`,"utf8");await rename(temporary,this.manifestFile);return{files:Object.keys(entries).length,createdAt:manifest.createdAt};}
  async verify(){let manifest;try{manifest=JSON.parse(await readFile(this.manifestFile,"utf8"));}catch(error){if(error.code==="ENOENT")return{status:"missing",ok:false,missing:[],changed:[]};throw error;}const missing=[];const changed=[];for(const [relative,expected] of Object.entries(manifest.entries)){const absolute=path.join(this.memoryDirectory,relative);try{if(await hashFile(absolute)!==expected)changed.push(relative);}catch(error){if(error.code==="ENOENT")missing.push(relative);else throw error;}}return{status:missing.length||changed.length?"altered":"intact",ok:missing.length===0&&changed.length===0,checked:Object.keys(manifest.entries).length,missing,changed,manifestAt:manifest.createdAt};}
}
