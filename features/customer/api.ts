import { useCallback } from "react";
import { z } from "zod";
import { apiRequest, ApiError } from "@/lib/http";
import { authClient } from "@/lib/auth/client";
import { currentSession, trackRequest, useSession } from "@/lib/auth/session";

export function useCustomerApi(){
  const {session}=useSession();
  const user=session?.user.id;
  return useCallback(async <T,>(path:string,schema:z.ZodType<T>,options:{method?:"GET"|"POST"|"PUT"|"PATCH"|"DELETE";body?:unknown;signal?:AbortSignal}={}):Promise<T>=>{
    if(!user||currentSession().session?.user.id!==user)throw new ApiError(401,"http_401");
    const token=await authClient()?.auth.getSession();
    if(!token?.data.session||token.error||token.data.session.user.id!==user||currentSession().session?.user.id!==user)throw new ApiError(401,"http_401");
    const controller=new AbortController();const untrack=trackRequest(controller);
    let data:unknown;
    try{data=await apiRequest<unknown>(`/customer${path}`,token.data.session.access_token,{...options,signal:options.signal?AbortSignal.any([options.signal,controller.signal]):controller.signal});}finally{untrack();}
    if(currentSession().session?.user.id!==user)throw new DOMException("Identity changed","AbortError");
    const parsed=schema.safeParse(data);
    if(!parsed.success){
      if(process.env.NODE_ENV==="development")console.warn("FORCE checkout response rejected",parsed.error.issues.map(issue=>({path:issue.path.join("."),code:issue.code})));
      throw new ApiError(502,"invalid_response");
    }
    return parsed.data;
  },[user]);
}
export function errorMessage(error:unknown){
  if(error instanceof Error&&error.message==="checkout_changed")return "El intento cambió en otra pestaña. Recarga esta página y revisa tus pedidos antes de continuar.";
  if(error instanceof ApiError){
    if(error.code==="locks_required")return "Este navegador no permite coordinar el envío seguro. Utiliza un navegador actualizado en HTTPS o localhost.";
    if(error.code==="profile_required")return "Completa tu nombre y teléfono antes de confirmar.";
    if(error.code==="email_not_verified")return "Confirma tu correo antes de continuar.";
    if(error.status===401)return "Tu sesión venció. Vuelve a ingresar; tu selección se conserva.";
    if(error.status===403)return "Esta cuenta no puede realizar esta operación. Revisa la confirmación de tu correo.";
    if(error.status===404)return "No encontramos este registro en tu cuenta.";
    if(error.status===409)return "La solicitud entra en conflicto con los datos registrados. Conservamos tu intento; revisa tus pedidos antes de continuar.";
    if(error.status===422)return "Revisa los campos indicados y tu selección. No se confirmó una solicitud nueva.";
    if(error.status===429)return "Hay demasiados intentos. Espera un momento antes de reintentar.";
    if(error.status===0||error.status>=500)return "No pudimos confirmar el resultado. Reintenta el mismo envío; tu selección se conserva.";
  }
  return "No pudimos completar la operación. Revisa tu conexión e inténtalo de nuevo.";
}
export function readErrorMessage(error:unknown,resource:string){
  if(error instanceof ApiError&&(error.status===0||error.status>=500))return `No pudimos consultar ${resource}. Vuelve a intentarlo; esta consulta no envía pedidos.`;
  return errorMessage(error);
}
