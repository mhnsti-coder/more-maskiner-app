import { createClient } from "npm:@supabase/supabase-js@2";
const cors={ "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods":"POST, OPTIONS" };
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),auth=req.headers.get("Authorization");
 if(!url||!anon||!service||!auth)return reply({error:"Server configuration or authorization is missing."},500);
 const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:userData,error:userError}=await userClient.auth.getUser(),caller=userData?.user;
 if(userError||!caller)return reply({error:"Du måste vara inloggad."},401);
 let body:{companyId?:string;email?:string;fullName?:string;role?:string};
 try{body=await req.json()}catch{return reply({error:"Ogiltig begäran."},400)}
 const companyId=String(body.companyId||""),email=String(body.email||"").trim().toLowerCase(),fullName=String(body.fullName||"").trim(),role=body.role==="admin"?"admin":"member";
 if(!companyId||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return reply({error:"Ange företag och giltig e-postadress."},400);
 if(fullName.length>120)return reply({error:"Namnet får vara högst 120 tecken."},400);
 const {data:membership}=await userClient.from("company_members").select("role").eq("company_id",companyId).eq("user_id",caller.id).maybeSingle();
 if(!membership||!["owner","admin"].includes(membership.role))return reply({error:"Du saknar behörighet att bjuda in användare."},403);
 if(role==="admin"&&membership.role!=="owner")return reply({error:"Endast ägaren kan bjuda in administratörer."},403);
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:page,error:listError}=await admin.auth.admin.listUsers({page:1,perPage:1000});
 if(listError)return reply({error:"Kunde inte kontrollera användarkontot."},500);
 let target=page.users.find(u=>u.email?.toLowerCase()===email)||null,invited=false;
 if(target){
  if(target.id===caller.id)return reply({error:"Du är redan medlem i företaget."},409);
  const {data:existing}=await admin.from("company_members").select("role").eq("company_id",companyId).eq("user_id",target.id).maybeSingle();
  if(existing)return reply({error:"Användaren tillhör redan företaget."},409);
 }else{
  const redirectTo=Deno.env.get("APP_URL")||req.headers.get("origin")||undefined;
  const {data,error}=await admin.auth.admin.inviteUserByEmail(email,{data:fullName?{full_name:fullName}:{},redirectTo});
  if(error||!data?.user)return reply({error:error?.message||"Inbjudan kunde inte skickas."},400);
  target=data.user;invited=true;
 }
 const {error:addError}=await admin.from("company_members").insert({company_id:companyId,user_id:target.id,role,invited_by:caller.id,full_name:fullName||target.user_metadata?.full_name||null});
 if(addError)return reply({error:"Kunde inte koppla kontot till företaget: "+addError.message},500);
 return reply({success:true,invited,email,role});
});
