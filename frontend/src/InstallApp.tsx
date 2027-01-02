import { useEffect, useState } from "react";
interface InstallPrompt extends Event {
  prompt:()=>Promise<void>;
  userChoice:Promise<{outcome:"accepted"|"dismissed";platform:string}>;
}
const standalone=()=>window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & {standalone?:boolean}).standalone===true;
export default function InstallApp(){
  const [installed,setInstalled]=useState(standalone);
  const [prompt,setPrompt]=useState<InstallPrompt|null>(null);
  const [help,setHelp]=useState(false);
  useEffect(()=>{
    const onPrompt=(e:Event)=>{e.preventDefault();setPrompt(e as InstallPrompt);};
    const onInstalled=()=>{setInstalled(true);setPrompt(null);setHelp(false);};
    const media=window.matchMedia("(display-mode: standalone)");
    const changed=()=>{if(standalone())onInstalled();};
    window.addEventListener("beforeinstallprompt",onPrompt);window.addEventListener("appinstalled",onInstalled);media.addEventListener("change",changed);
    return()=>{window.removeEventListener("beforeinstallprompt",onPrompt);window.removeEventListener("appinstalled",onInstalled);media.removeEventListener("change",changed);};
  },[]);
  async function install(){
    if(!prompt){setHelp(h=>!h);return;}
    const deferred=prompt;setPrompt(null);
    try{await deferred.prompt();const choice=await deferred.userChoice;if(choice.outcome==="accepted")setHelp(false);else setHelp(true);}
    catch{setHelp(true);}
  }
  if(installed)return <p className="orator-installed">✓ Orator AI app installed</p>;
  return <div className="orator-install-wrap">
    <button type="button" className="orator-install-button" onClick={()=>void install()}>Install Orator AI</button>
    {help&&<div className="orator-install-help" role="status">On Android, open this website in Chrome, tap the three-dot menu, then choose <strong>Install app</strong> or <strong>Add to Home screen</strong>. If using an in-app browser, first open in Chrome. Availability depends on your browser. The installed web app still needs internet for cloud speech and first-time model downloads.</div>}
  </div>;
}
