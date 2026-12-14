import assert from 'node:assert/strict';
export const checks=['user-goal','interaction-and-recovery','accessibility','design-system','evidence-and-scope'];
export const artifactPath='ux/work/journey.json';
export const designPath='ux/work/journey.md';
export const now='2026-12-14T03:32:00.000Z';
export const eventFor=(id,action,target,data={})=>({id,action,target,at:now,by:'Synthetic project reviewer',source:'Synthetic pilot session, evidence '+id,note:'Fixture for the design-cycle checks.',...data});
export const discovery={
 research:'none',users:['Members trying to finish the primary task'],goal:'Complete the task without having to contact support.',
 evidence:[],assumptions:[{claim:'Short labels will help users compare their options.',nextCheck:'Ask three participants to choose between two equivalent options.'}],
 options:[{label:'Guided path',tradeoff:'Less to learn but fewer choices visible at once.'},{label:'Summary view',tradeoff:'Everything visible but more details to scan.'}],
 preferred:'Guided path'
};
export const direction={users:discovery.users,goal:discovery.goal,requirements:['Show the next action in plain language.'],inScope:['Identify the next action.'],outOfScope:['Account management.'],successChecks:['Find the next action without moderator help.']};
export const outcome=scope=>({type:'journey',scope,title:'Complete the primary task',summary:'Explore the path from successful entry to the next action.',
 scenario:'A member opens the summary while on their phone.',successMeasure:'The member explains the next action without help.',
 stages:[{name:'Read the summary',goal:'Check the next step',action:'Open the summary',painPoint:'Long headings may be hard to scan',opportunity:'Use one short action label',recovery:'Provide a clear return to the main screen',basis:'hypothesis',nextCheck:'Ask a participant to start the task and recover from leaving the summary.'}]});
export const reviewFor=(more={})=>({artifact:artifactPath,designFiles:[designPath],method:'separate-self-review',verdict:'ready',checks:checks.map(area=>({area,status:'pass',note:'Checked the synthetic design against '+area+'.'})),findings:[],addressedFeedback:[],...more});
export async function seedReviewed({scope,put,record,prefix='cycle'}){
 for(const e of [
  eventFor(prefix+'-research','record-discovery',scope,{discovery}),
  eventFor(prefix+'-direction','confirm-direction',scope,{direction})
 ]){const r=await record(e);assert.equal(r.exit,0,JSON.stringify(r));}
 await put(artifactPath,outcome(scope));await put(designPath,'# Draft design\nShow one clear next action.');
 const r=await record(eventFor(prefix+'-review','review-design',scope,{review:reviewFor()}));
 assert.equal(r.exit,0,JSON.stringify(r));
}
