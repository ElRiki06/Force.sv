import {afterEach,describe,expect,it,vi} from "vitest";
import {apiRequest,ApiError} from "@/lib/http";
vi.mock("@/lib/auth/config",()=>({publicConfig:()=>({apiUrl:"https://api.example.test/api/v1"})}));
afterEach(()=>vi.unstubAllGlobals());
describe("shared HTTP boundary",()=>{
 it("handles DELETE 204 without JSON or request body",async()=>{const fetch=vi.fn().mockResolvedValue(new Response(null,{status:204}));vi.stubGlobal("fetch",fetch);await expect(apiRequest("/customer/addresses/id","fixture",{method:"DELETE"})).resolves.toBeUndefined();expect(fetch.mock.calls[0][1].body).toBeUndefined();expect(fetch.mock.calls[0][1].credentials).toBe("omit");});
 it("rejects incomplete successful responses",async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response("{}",{status:200})));await expect(apiRequest("/customer/orders","fixture")).rejects.toMatchObject({status:502});});
 it("keeps safe validation fields and retry delay",async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({error:{code:"validation_failed",fields:{phone:["Invalid"]}}}),{status:422,headers:{"Retry-After":"60"}})));await expect(apiRequest("/customer/me","fixture")).rejects.toMatchObject({status:422,fields:{phone:["Invalid"]},retryAfter:"60"});});
 it("does not return exception details from a network failure",async()=>{vi.stubGlobal("fetch",vi.fn().mockRejectedValue(new Error("sensitive-internal-detail")));try{await apiRequest("/customer/orders","fixture");expect.fail();}catch(error){expect(error).toBeInstanceOf(ApiError);expect(String(error)).not.toContain("sensitive-internal-detail");}});
});
