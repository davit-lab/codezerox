import { useState, useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { ChatAttachment } from '@/components/ai/chatFiles';
export interface AIMessage { role:'user'|'assistant'; content:string; attachments?:ChatAttachment[] }
export interface PageContext { page:number; text:string; title:string }
export const useAIChat=(bookId?:string)=>{
 const [messages,setMessages]=useState<AIMessage[]>([]),[isLoading,setIsLoading]=useState(false); const queryClient=useQueryClient(); const lock=useRef(false),controller=useRef<AbortController|null>(null),conversation=useRef<string|null>(null);
 const setConversationId=useCallback((id:string|null)=>{conversation.current=id;},[]);
 const sendMessage=useCallback(async(content:string,attachments:ChatAttachment[]=[],pageContext?:PageContext)=>{
 if(lock.current||!content.trim())return false;lock.current=true;setIsLoading(true);const abort=new AbortController();controller.current=abort;
 const userMessage:AIMessage={role:'user',content:content.trim(),attachments};setMessages(prev=>[...prev,userMessage]);let answer='';let success=false;
 try {const {data:{session}}=await supabase.auth.getSession();if(!session)throw new Error('გთხოვთ გაიაროთ ავტორიზაცია');
 const response=await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-tutor`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.access_token}`},body:JSON.stringify({messages:[userMessage],conversationId:conversation.current,bookId,pageContext}),signal:abort.signal});
 if(!response.ok){const data=await response.json();throw new Error(data.error||'პასუხი ვერ მივიღეთ');}if(!response.body)throw new Error('პასუხი ცარიელია');
 setMessages(prev=>[...prev,{role:'assistant',content:''}]);const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
 while(true){const {done,value}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});let index:number;while((index=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,index).trim();buffer=buffer.slice(index+1);if(!line.startsWith('data:'))continue;const text=line.slice(5).trim();if(text==='[DONE]'){success=true;continue;}const event=JSON.parse(text);if(event.error){if(event.filtered){answer='';setMessages(prev=>prev.slice(0,-1));}throw new Error(event.error);}const delta=event.choices?.[0]?.delta?.content;if(delta){answer+=delta;setMessages(prev=>[...prev.slice(0,-1),{role:'assistant',content:answer}]);}}}
 }catch(error){if(!abort.signal.aborted)toast.error(error instanceof Error?error.message:'პასუხი ვერ მივიღეთ');}finally{controller.current=null;lock.current=false;setIsLoading(false);queryClient.invalidateQueries({queryKey:['ai-conversations']});queryClient.invalidateQueries({queryKey:['conversation-messages']});}return success;
 },[bookId,queryClient]);
 const clearMessages=useCallback(()=>{if(lock.current)return;setMessages([]);conversation.current=null;},[]);
 const stop=useCallback(()=>controller.current?.abort(),[]);
 return {messages,isLoading,sendMessage,clearMessages,setMessages,setConversationId,stop};
};
