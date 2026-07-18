import { randomUUID } from "node:crypto";
const clamp=(value)=>Math.min(1,Math.max(0,Number(value)));

export class PredictionCore {
  constructor(store) { this.store=store; }
  async record({statement,confidence=.5,dueAt=null,provenance=[]}) {
    if (!String(statement||"").trim()) throw new Error("prédiction vide");
    const prediction={id:randomUUID(),statement:String(statement).trim(),confidence:clamp(confidence),dueAt:dueAt?new Date(dueAt).toISOString():null,provenance:provenance.map(String),createdAt:new Date().toISOString(),evaluation:null};
    return this.store.update({type:"prediction.recorded",predictionId:prediction.id},(state)=>{state.predictions.push(prediction);return prediction;});
  }
  async evaluate(id,{verdict,evidence=[],note=""}) {
    if (!["true","partial","false","indeterminate"].includes(verdict)) throw new Error("verdict invalide");
    return this.store.update({type:"prediction.evaluated",predictionId:id,verdict},(state)=>{
      const prediction=state.predictions.find((item)=>item.id===id); if(!prediction) throw new Error("prédiction introuvable");
      if(prediction.evaluation) throw new Error("prédiction déjà évaluée");
      prediction.evaluation={verdict,evidence:evidence.map(String),note:String(note),evaluatedAt:new Date().toISOString()}; return prediction;
    });
  }
  async pending(now=new Date()) { const state=await this.store.load(); return state.predictions.filter((item)=>!item.evaluation).map((item)=>({...item,due:Boolean(item.dueAt&&new Date(item.dueAt)<=now)})); }
  async stats(){const state=await this.store.load();return{predictions:state.predictions.length,pending:state.predictions.filter((item)=>!item.evaluation).length,evaluated:state.predictions.filter((item)=>item.evaluation).length};}
}
