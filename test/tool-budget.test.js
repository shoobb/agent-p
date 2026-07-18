import test from"node:test";import assert from"node:assert/strict";import{ToolBudget}from"../src/tool-budget.js";
test("le budget externe interrompt la conversation au cinquième outil",()=>{const budget=new ToolBudget(5);for(let index=1;index<5;index++)assert.equal(budget.consume().reached,false);assert.equal(budget.consume().reached,true);assert.equal(budget.reset().used,0);});
