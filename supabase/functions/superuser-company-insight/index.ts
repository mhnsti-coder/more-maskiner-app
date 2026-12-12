import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
 "https://byggkalk-test.vercel.app",
 "https://more-maskiner-app-git-byggkalk-boxar-och-fr-dfebce-mhnsti-coder.vercel.app",
 "https://more-maskiner-3w9plat6b-mhnsti-coder.vercel.app",
 "http://localhost:5173","http://127.0.0.1:5173",
]);
const isAllowedOrigin=(origin:string|null)=>{
 if(!origin)return false;if(allowedOrigins.has(origin))return true;
 try{const u=new URL(origin);return u.protocol==="https:"&&/^more-maskiner-app-(?:git-)?[a-z0-9-]+-mhnsti-coder\.vercel\.app$/.test(u.hostname);}catch{return false;}
};
const headers=(origin:string|null)=>({"Access-Control-Allow-Origin":isAllowedOrigin(origin)?origin!:"https://byggkalk-test.vercel.app","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"});
const reply=(body:unknown,status=200,origin:string|null=null)=>new Response(JSON.stringify(body),{status,headers:{...headers(origin),"Content-Type":"application/json"}});
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

Deno.serve(async(req)=>{
 const origin=req.headers.get("Origin");
 if(req.method==="OPTIONS")return new Response("ok",{headers:headers(origin)});
 if(origin&&!isAllowedOrigin(origin))return reply({error:"Origin not allowed."},403,origin);
 if(req.method!=="POST")return reply({error:"Method not allowed."},405,origin);
 const url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),authorization=req.headers.get("Authorization");
 if(!url||!anon||!service||!authorization)return reply({error:"Server configuration or authorization is missing."},500,origin);
 const callerClient=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:authData,error:authError}=await callerClient.auth.getUser();
 if(authError||!authData?.user)return reply({error:"Du måste vara inloggad."},401,origin);
 const {data:allowed,error:roleError}=await callerClient.rpc("is_superuser");
 if(roleError||allowed!==true)return reply({error:"Endast global superuser har åtkomst."},403,origin);
 let body:{action?:string;companyId?:string;projectId?:string;calculationId?:string};
 try{body=await req.json();}catch{return reply({error:"Ogiltig begäran."},400,origin);}
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const audit=async(companyId:string,projectId:string|null,action:string)=>{
  const {error}=await callerClient.rpc("record_superuser_audit",{p_action:action,p_target_user_id:null,p_details:{company_id:companyId,project_id:projectId,source:"Företagsinsyn"}});
  if(error)throw new Error("Insynen stoppades eftersom revisionsloggen inte kunde sparas.");
 };
 try{
  if(body.action==="list_company_data"){
   if(!UUID.test(body.companyId||""))return reply({error:"Ogiltigt företags-ID."},400,origin);
   await audit(body.companyId!,null,"view_company_insight");
   const [{data:projects,error:projectError},{data:calculations,error:calcError}]=await Promise.all([
    admin.from("projects").select("id,company_id,name,customer,address,notes,status,created_at,updated_at").eq("company_id",body.companyId).order("updated_at",{ascending:false}),
    admin.from("build_saved_calculations").select("id,company_id,project_id,title,calculation_type,input_values,result_values,notes,created_at,updated_at").eq("company_id",body.companyId).order("updated_at",{ascending:false}),
   ]);
   if(projectError||calcError)throw new Error("Kunde inte läsa företagets projekt eller kalkyler.");
   const projectNames=new Map((projects||[]).map(p=>[p.id,p.name]));
   return reply({projects:projects||[],calculations:(calculations||[]).map(c=>({...c,project_name:projectNames.get(c.project_id)||null}))},200,origin);
  }
  if(body.action==="get_project_detail"){
   if(!UUID.test(body.companyId||"")||!UUID.test(body.projectId||""))return reply({error:"Ogiltigt företags- eller projekt-ID."},400,origin);
   await audit(body.companyId!,body.projectId!,"view_company_project_insight");
   const {data:project,error:projectError}=await admin.from("projects").select("id,company_id,name,customer,address,notes,status,created_at,updated_at").eq("id",body.projectId).eq("company_id",body.companyId).single();
   if(projectError||!project)return reply({error:"Projektet kunde inte hittas för valt företag."},404,origin);
   const [{data:photos,error:photoError},{data:openings,error:openingError}]=await Promise.all([
    admin.from("project_photos").select("id,project_id,company_id,name,storage_path,mime_type,file_size,created_at").eq("project_id",body.projectId).eq("company_id",body.companyId).order("created_at"),
    admin.from("project_openings").select("id,photo_id,marker_number,opening_type,module_width_mm,module_height_mm,x_percent,y_percent,notes").eq("project_id",body.projectId).eq("company_id",body.companyId).order("marker_number"),
   ]);
   if(photoError||openingError)throw new Error("Kunde inte läsa projektets bilder eller markeringar.");
   const facades=await Promise.all((photos||[]).map(async photo=>{
    const {data,error}=await admin.storage.from("project-photos").createSignedUrl(photo.storage_path,300);
    if(error)throw new Error("Kunde inte skapa säker visningslänk för en fasadbild.");
    return {...photo,signed_url:data.signedUrl,openings:(openings||[]).filter(o=>o.photo_id===photo.id)};
   }));
   return reply({project,facades},200,origin);
  }
  if(body.action==="get_calculation_detail"){
   if(!UUID.test(body.companyId||"")||!UUID.test(body.calculationId||""))return reply({error:"Ogiltigt företags- eller beräknings-ID."},400,origin);
   await audit(body.companyId!,null,"view_company_calculation_insight");
   const {data:calculation,error:calculationError}=await admin.from("build_saved_calculations").select("id,company_id,project_id,title,calculation_type,input_values,result_values,notes,created_at,updated_at").eq("id",body.calculationId).eq("company_id",body.companyId).single();
   if(calculationError||!calculation)return reply({error:"Beräkningen kunde inte hittas för valt företag."},404,origin);
   let projectName:string|null=null;
   if(calculation.project_id){
    const {data:project}=await admin.from("projects").select("name").eq("id",calculation.project_id).eq("company_id",body.companyId).maybeSingle();
    projectName=project?.name||null;
   }
   return reply({calculation:{...calculation,project_name:projectName}},200,origin);
  }
  if(body.action==="list_time_estimates"){
   if(!UUID.test(body.companyId||""))return reply({error:"Ogiltigt företags-ID."},400,origin);
   await audit(body.companyId!,null,"view_company_time_estimates");
   const {data:rows,error}=await admin.from("build_saved_calculations")
    .select("id,company_id,project_id,title,input_values,result_values,created_at,updated_at")
    .eq("company_id",body.companyId).eq("calculation_type","time_estimate").order("updated_at",{ascending:false});
   if(error)throw new Error("Kunde inte läsa företagets tidsuppskattningar.");
   const projectIds=[...new Set((rows||[]).map(row=>row.project_id).filter(Boolean))];
   const {data:projects,error:projectsError}=projectIds.length
    ?await admin.from("projects").select("id,name").eq("company_id",body.companyId).in("id",projectIds)
    :{data:[],error:null};
   if(projectsError)throw new Error("Kunde inte läsa projektnamnen för tidsuppskattningarna.");
   const names=new Map((projects||[]).map(project=>[project.id,project.name]));
   return reply({timeEstimates:(rows||[]).map(row=>({...row,project_name:names.get(row.project_id)||null}))},200,origin);
  }
  if(body.action==="list_diary_entries"){
   if(!UUID.test(body.companyId||""))return reply({error:"Ogiltigt företags-ID."},400,origin);
   await audit(body.companyId!,null,"view_company_diary");
   const {data:entries,error}=await admin.from("project_diary_entries")
    .select("id,company_id,user_id,project_id,project_name,work_date,entry_type,hours,start_time,end_time,break_minutes,comment,created_at,updated_at")
    .eq("company_id",body.companyId).order("work_date",{ascending:false}).order("start_time",{ascending:true}).order("created_at",{ascending:true});
   if(error)throw new Error("Kunde inte läsa företagets dagbok.");
   const userIds=[...new Set((entries||[]).map(entry=>entry.user_id))];
   const authors=await Promise.all(userIds.map(async userId=>{
    const {data,error}=await admin.auth.admin.getUserById(userId);
    if(error||!data?.user)return [userId,"Användare"] as const;
    const metadata=data.user.user_metadata||{};
    const name=typeof metadata.full_name==="string"&&metadata.full_name.trim()?metadata.full_name.trim():data.user.email||"Användare";
    return [userId,name] as const;
   }));
   const authorNames=new Map(authors);
   return reply({entries:(entries||[]).map(entry=>({...entry,author_name:authorNames.get(entry.user_id)||"Användare"}))},200,origin);
  }
  return reply({error:"Okänd åtgärd."},400,origin);
 }catch(error){return reply({error:error instanceof Error?error.message:"Ett oväntat fel uppstod."},500,origin);}
});
