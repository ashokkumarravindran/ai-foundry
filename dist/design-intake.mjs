// The presentation starts without design-system notes. The same editor accepts manually
// sourced references, examples, or references imported from any user-supplied artifact.
export const sampleProjectFiles=[
 ['01-project-brief.md','Business requirements.md']
];
const sampleBriefId='demo-'+sampleProjectFiles[0][0];
export const hasSampleBrief=(documents=[])=>documents.some(doc=>doc.id===sampleBriefId);

export function sampleSetupDefaults({documents,alreadyStarted,projectRepo,runtime,outputs,assistance}){
 if(alreadyStarted||!hasSampleBrief(documents))return null;
 return {
  output:outputs.join('\n'),
  repoStatus:projectRepo?.trim()?'link':'unknown',
  runtime:runtime||'Claude Code',
  assist:[...assistance]
 };
}
export const exampleDesignReferences=[
 ['Usage guidance','https://grove.nj.gov/'],
 ['Component examples','https://storybook.grove.nj.gov/'],
 ['Code package','@newjersey/njwds@2.12.1']
];
export function referenceReviewReady(reviewed,key,draft,noLibraryDraft,noLibraryRecorded){
 return reviewed===key&&draft===null&&(noLibraryDraft===null||noLibraryDraft===noLibraryRecorded);
}
export function referencePasteRows(plain){
 return String(plain||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
}

// Starter references are editable suggestions, never part of project-file extraction.
export function referenceEditorValues(saved, isSample, previouslyReviewed){
 if(saved.length||!isSample||previouslyReviewed)return saved;
 return exampleDesignReferences.map(([,value])=>value);
}
