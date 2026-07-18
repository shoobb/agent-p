export class ToolBudget {
  constructor(limit=5){this.limit=limit;this.used=0;}
  reset(){this.used=0;return this;}
  consume(){this.used+=1;return{used:this.used,limit:this.limit,reached:this.used>=this.limit};}
}
