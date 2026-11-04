import { ApiError } from "@/lib/http";
import { orderEnvelope } from "./contracts";
import type { CheckoutIntent } from "./checkout-domain";
import type { z } from "zod";

type Response = z.infer<typeof orderEnvelope>;
export async function confirmAttempt(intent: CheckoutIntent, post:()=>Promise<Response>, checking:()=>void):Promise<Response> {
  const attempt=async()=>{
    const response=await post();
    if(!response.meta || response.data.items.length!==intent.body.items.length || response.data.items.some(item=>!intent.body.items.some(sent=>sent.product_id===item.product_id&&sent.variant_id===item.variant_id&&sent.quantity===item.quantity)))throw new ApiError(502,"invalid_response");
    return response;
  };
  try{return await attempt();}catch(error){
    if(!(error instanceof ApiError)||!(error.status===0||error.status>=500))throw error;
    checking();return attempt();
  }
}
