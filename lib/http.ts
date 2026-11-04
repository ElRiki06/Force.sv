import { publicConfig } from "./auth/config";
export class ApiError extends Error {
  constructor(public status:number, public code:string, public fields?:Record<string,string[]>, public retryAfter?:string|null){super(code);}
}
export async function apiRequest<T>(path:string,token:string,options:{signal?:AbortSignal;method?:"GET"|"PUT"|"POST"|"PATCH"|"DELETE";body?:unknown}={}):Promise<T>{
  const config=publicConfig();if(!config)throw new ApiError(0,"configuration");
  let response:Response;
  try{
    response=await fetch(`${config.apiUrl}${path}`,{method:options.method??"GET",signal:options.signal?AbortSignal.any([options.signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000),cache:"no-store",credentials:"omit",redirect:"error",headers:{Accept:"application/json",Authorization:`Bearer ${token}`,...(options.body!==undefined?{"Content-Type":"application/json"}:{})},body:options.body!==undefined?JSON.stringify(options.body):undefined});
  }catch(error){if(options.signal?.aborted)throw error;throw new ApiError(0,"network");}
  if(response.ok&&response.status===204)return undefined as T;
  const json:unknown=await response.json().catch(()=>null);
  if(!response.ok){
    const failure=json as {error?:{code?:string;fields?:Record<string,string[]>}}|null;
    throw new ApiError(response.status,failure?.error?.code??"request_failed",failure?.error?.fields,response.headers.get("Retry-After"));
  }
  if(!json||typeof json!=="object"||!("data"in json))throw new ApiError(502,"invalid_response");
  return json as T;
}

