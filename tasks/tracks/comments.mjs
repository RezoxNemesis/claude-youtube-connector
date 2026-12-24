// Posts one comment per video, only if the video is public and the channel has not commented yet.
import fs from "node:fs";
import { createGoogle, refreshTokenAuth } from "../../src/core.mjs";
const raw=(process.env.YT_CLOUD_KEY||"").replace(/\s+/g,"");let cred;
for(const t of [raw,Buffer.from(raw,"base64").toString("utf8")]){try{const j=JSON.parse(t);if(j.refresh_token){cred=j;break}}catch{}}
if(!cred) throw new Error("no cloud key");
const g=createGoogle(refreshTokenAuth(cred),()=>{});
const jobs=JSON.parse(fs.readFileSync(new URL("./jobs.json",import.meta.url),"utf8"));
const ch=await g.myChannel();
for(const j of jobs){
  const [v]=await g.getVideos([j.video_id]);
  const p=v?.status?.privacyStatus; 
  if(p!=="public"){console.log(j.video_id,"not public:",p);continue}
  const r=await g.yt("GET","commentThreads",{part:"snippet",videoId:j.video_id,maxResults:100});
  const mine=(r.items||[]).some(i=>i.snippet.topLevelComment.snippet.authorChannelId?.value===ch.id);
  if(mine){console.log(j.video_id,"already has the channel's comment");continue}
  await g.yt("POST","commentThreads",{part:"snippet"},{snippet:{channelId:ch.id,videoId:j.video_id,topLevelComment:{snippet:{textOriginal:j.comment}}}});
  console.log(j.video_id,"comment posted");
}
