export const programs=[
 {key:'pantry',name:'Community Pantry Credit',category:'food',description:'A fictional monthly grocery credit for households looking for food support.'},
 {key:'rent',name:'Bridge Rent Support',category:'housing',description:'A fictional short-term rental assistance program for households facing a gap.'},
 {key:'utility',name:'Home Energy Relief',category:'utilities',description:'A fictional utility credit for households having difficulty with energy bills.'},
];
export function filterPrograms(category){return programs.filter(x=>category==='all'||x.category===category);}
export function estimate(residency,need){
 if(!['yes','no','unsure'].includes(residency)||!['yes','no','unsure'].includes(need))throw Error('Choose an answer for both questions.');
 if(residency==='no'||need==='no')return {title:'Not a match in this scenario',body:'One answer does not match the fictional checklist. Browse another program to try a different scenario.'};
 if(residency==='unsure'||need==='unsure')return {title:'More information would be needed',body:'One answer is unknown. A real program would verify details before making any decision.'};
 return {title:'Possible match in this scenario',body:'Your answers match the fictional checklist. In a real service, the next step would be checking the program’s official rules before applying. This demo does not submit anything.'};
}
