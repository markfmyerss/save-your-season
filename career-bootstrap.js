let careerInitialRecord=null;
const careerBootPromise=(async()=>{
  const loading=document.querySelector("#career-loading"),main=document.querySelector("main");
  try{
    for(const src of careerRuntimeScripts){const preload=document.createElement("link");preload.rel="preload";preload.as="script";preload.href=src;document.head.append(preload);}
    const params=new URLSearchParams(location.search), requested=params.get("save");
    const id=validCareerId(requested)?requested:legacyCareerId;
    careerInitialRecord=await openStoredCareer(id);
    if(!careerInitialRecord&&!(id!==legacyCareerId&&careerClubs.includes(params.get("club")))){
      location.replace("./#my-saves");return false;
    }
    for(const src of careerRuntimeScripts){
      await new Promise((resolve,reject)=>{
        const script=document.createElement("script");script.src=src;script.async=false;
        let failed=false;
        const onError=event=>{if(event.filename&&event.filename.endsWith(src)){failed=true;reject(event.error??Error("Career script error"));}};
        window.addEventListener("error",onError);
        script.onload=()=>{window.removeEventListener("error",onError);if(!failed)resolve();};
        script.onerror=()=>{window.removeEventListener("error",onError);reject(Error("Could not load "+src));};
        document.head.append(script);
      });
    }
    if(!managedClub)throw Error("Career could not be opened");
    main.hidden=false;
    initializeSeason();
    removeSignedShortlistTargets();
    if(careerWriteInFlight)await careerWriteInFlight;
    if(initialCareerSettings&&lastStoredSeason===null&&!careerSaveFailed)await storeSeason();
    careerInitialRecord=null;main.removeAttribute("inert");loading.hidden=true;
    return true;
  }catch(error){
    main.hidden=true;console.error("Career startup failed",error);
    loading.textContent="This career could not be opened safely. Your saved data has not been replaced. ";
    const back=document.createElement("a");back.href="./#my-saves";back.textContent="Return to My Saves";loading.append(back);
    return false;
  }
})();
