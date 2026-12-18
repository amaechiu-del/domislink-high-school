import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const here = new URL('../',import.meta.url);
export const policy=JSON.parse(readFileSync(new URL('config/deis-generation-policy.json',here),'utf8'));
export function plan(syllabus,reviewMode=policy.reviewMode) {
  if(!policy.reviewModes.includes(reviewMode))throw new Error('invalid review mode');
  const jobs=new Map();
  function add(scope,kind) {
    const id=createHash('sha256').update(JSON.stringify([scope,kind,policy.policyVersion,reviewMode])).digest('hex');
    jobs.set(id,{id,...scope,kind,automaticGeneration:true,reviewMode,reviewGatePassed:reviewMode==='optional',sourceStatus:'unverified',officialClaimsAllowed:false,officialExamMaterial:false,publicationAllowed:false,providerCalls:0});
  }
  for(const [level,exams] of Object.entries(syllabus))for(const [authority,section] of Object.entries(exams))for(const [subject,topics] of Object.entries(section.subjects??{})){
    if(!Array.isArray(topics)||topics.some(t=>typeof t!=='string'||!t.trim()))throw new Error('invalid topic list');
    const scope={level,authority,subject};
    for(const kind of ['Syllabi','Courses','Mock examinations','PWAs'])add(scope,kind);
    for(const topic of topics)for(const kind of ['Lessons','Questions','Visual aids'])add({...scope,topic},kind);
  }
  return [...jobs.values()];
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2);
  if(args.length>1)throw new Error('usage: node scripts/deis-draft-plan.mjs [optional|single|independent]');
  const syllabus=JSON.parse(readFileSync(new URL('syllabuses.json',here),'utf8').replace(/^\uFEFF/,''));
  console.log(JSON.stringify({mode:'draft-plan',policyVersion:policy.policyVersion,jobs:plan(syllabus,args[0])},null,2));
}
