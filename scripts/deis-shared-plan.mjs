import {readFileSync,realpathSync} from "node:fs";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
import {policy} from "./deis-draft-plan.mjs";

export const centralRevision="42ce95f4bac9a7fc14300f328f213dec3745da74";
const syllabusFile=new URL("../syllabuses.json",import.meta.url);
const sha=s=>createHash("sha256").update(s).digest("hex");
const read=file=>JSON.parse(readFileSync(file,"utf8").replace(/^\uFEFF/,""));
export function templateInput(syllabus,{level,authority,subject,previous,reviewMode=policy.reviewMode}={}){
 if(!/^([js]ss[123])$/.test(level??"")||!["nerdc","waec","neco"].includes(authority)||typeof subject!=="string"||!subject.trim()||!policy.reviewModes.includes(reviewMode))throw Error("Unsupported local High School pathway");
 function topics(data){
  const subjects=data?.[level]?.[authority]?.subjects;
  if(!subjects||!Object.hasOwn(subjects,subject)||!Array.isArray(subjects[subject]))throw Error("Unknown subject");
  const entries=subjects[subject].map(title=>{if(typeof title!=="string"||!title.trim())throw Error("Invalid topic");return title.trim();});
  return [...new Set(entries)].sort().map(title=>({id:"topic-"+sha(title),title,objectives:[]}));
 }
 return {academy:"high-school",courseId:level+"."+authority+"."+sha(subject).slice(0,24),authorityId:authority.toUpperCase(),qualification:level.toUpperCase(),subject,country:"NG",currentTopics:topics(syllabus),previousTopics:previous===undefined?[]:topics(previous),reviewMode,instructionVersion:"high-school-deis-"+policy.policyVersion+"-"+reviewMode};
}
export function runSharedPlan(root,input){
 root=realpathSync(root);
 const git=args=>execFileSync("git",["-C",root,...args],{encoding:"utf8",timeout:10000}).trim();
 if(realpathSync(git(["rev-parse","--show-toplevel"]))!==root||git(["rev-parse","HEAD"])!==centralRevision||git(["status","--porcelain","--untracked-files=all"]))throw Error("Clean pinned PWA Central checkout required");
 return JSON.parse(execFileSync(process.execPath,[join(root,"scripts/plan-academy-revision.mjs")],{input:JSON.stringify(input),encoding:"utf8",timeout:30000,maxBuffer:32*1024*1024}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [root,level,authority,subject,reviewMode,previousFile,...extra]=process.argv.slice(2);
 if(!root||!level||!authority||!subject||extra.length)throw Error("Usage: node scripts/deis-shared-plan.mjs CENTRAL_ROOT LEVEL AUTHORITY SUBJECT [REVIEW_MODE] [PREVIOUS_SYLLABUS_JSON]");
 console.log(JSON.stringify(runSharedPlan(root,templateInput(read(syllabusFile),{level,authority,subject,reviewMode,previous:previousFile?read(previousFile):undefined})),null,2));
}
