import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import bhoomiAvatar from "@/assets/bhoomi-avatar.jpg";

export type ChatMessage = { role: "user" | "assistant"; content: string };

const WELCOME: ChatMessage = {
  role: "assistant",
  content:
    "Pranam! 🙏 Welcome to our real estate portal. My name is Bhoomi. Are you looking for a Plot (Jameen), Apartment, or Independent House today?",
};

export function BhoomiChat({ className }: { className?: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [isFirstMessage, setIsFirstMessage] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const conversationIdRef = useRef(0);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isTyping]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function startNewChat() {
    conversationIdRef.current += 1;
    setMessages([WELCOME]);
    setInput("");
    setIsTyping(false);
    setHasEnded(false);
    setIsFirstMessage(true);
    inputRef.current?.focus();
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || isTyping) return;

    const startsFreshChat = hasEnded;
    if (startsFreshChat) {
      conversationIdRef.current += 1;
    }
    const requestConversationId = conversationIdRef.current;
    const userMessage: ChatMessage = { role: "user", content: text };
    const history = startsFreshChat ? [WELCOME, userMessage] : [...messages, userMessage];
    setMessages(history);
    setInput("");
    setIsTyping(true);
    setHasEnded(false);
    setIsFirstMessage(false);

    try {
      const priorHistory = (startsFreshChat || isFirstMessage ? [] : messages).map((m) => ({
        role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
        text: m.content,
      }));
      const { data, error } = await supabase.functions.invoke("bhoomi-chat", {
        body: { message: text, history: priorHistory },
      });
      if (error) throw error;
      if (requestConversationId === conversationIdRef.current) {
        setMessages((m) => [
          ...m,
          {
            role: "assistant",
            content:
              (data?.reply as string) ??
              "Sorry, I could not understand that. Could you please repeat?",
          },
        ]);
        setHasEnded(data?.ended === true);
      }
    } catch (err) {
      console.error("[bhoomi-chat] invoke failed", err);
      if (requestConversationId === conversationIdRef.current) {
        setMessages((m) => [
          ...m,
          {
            role: "assistant",
            content: "Kshama kijiye 🙏 — I'm having trouble connecting right now. Please try again.",
          },
        ]);
      }
    } finally {
      if (requestConversationId === conversationIdRef.current) {
        setIsTyping(false);
        inputRef.current?.focus();
      }
    }
  }


  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xl",
        className,
      )}
    >
      {/* Header */}
      <header className="flex items-center gap-3 border-b border-border/60 bg-primary px-4 py-3 text-primary-foreground">
        <img
          src={bhoomiAvatar}
          alt="Bhoomi, virtual assistant"
          className="h-10 w-10 rounded-full object-cover ring-2 ring-accent"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-tight">Bhoomi — Virtual Assistant</p>
          <p className="flex items-center gap-1.5 text-xs opacity-80">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Online
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto shrink-0 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
          onClick={startNewChat}
        >
          New chat
        </Button>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-muted/40 px-4 py-4">
        {messages.map((m, i) => (
          <div
            key={i}
            className={cn("flex items-end gap-2", m.role === "user" ? "justify-end" : "justify-start")}
          >
            {m.role === "assistant" && (
              <img src={bhoomiAvatar} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
            )}
            <div
              className={cn(
                "max-w-[80%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-sm",
                m.role === "user"
                  ? "rounded-br-sm bg-primary text-primary-foreground"
                  : "rounded-bl-sm border border-border bg-card text-card-foreground",
              )}
            >
              {m.content}
            </div>
          </div>
        ))}

        {hasEnded && (
          <div className="flex flex-col items-center gap-1 pt-1 text-center">
            <p className="text-xs text-muted-foreground">This chat has ended.</p>
            <Button type="button" variant="link" size="sm" className="h-auto px-2 py-0" onClick={startNewChat}>
              Start new chat
            </Button>
          </div>
        )}

        {isTyping && (
          <div className="flex items-end gap-2">
            <img src={bhoomiAvatar} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
            <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-border bg-card px-3.5 py-2 text-xs text-muted-foreground">
              <span className="flex gap-1">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:0ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:150ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:300ms]" />
              </span>
              Bhoomi is typing...
            </div>
          </div>
        )}
      </div>

      {/* Composer */}
      <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-border bg-card px-3 py-3">
        <Input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message..."
          className="h-10 rounded-full"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!input.trim() || isTyping}
          className="h-10 w-10 shrink-0 rounded-full"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
