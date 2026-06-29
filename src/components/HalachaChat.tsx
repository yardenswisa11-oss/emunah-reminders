import { useEffect, useRef, useState } from "react";
import { Send, Loader2, X, User } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useGender } from "@/hooks/useGender";
import rabbiAvatar from "@/assets/rabbi-avatar.png";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTED_QUESTIONS = [
  "מה דין הפרשת חלה מבצק קטן?",
  "האם מותר לבשל בשבת על פלטה?",
  "מתי מתחילים לומר 'משיב הרוח'?",
  "כיצד מקיימים מצוות הפרשת חלה?",
];

const STORAGE_KEY = "halacha_chat_messages";
const RABBI_NAME = "רבי";

const HalachaChat = () => {
  const { g } = useGender();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setMessages(JSON.parse(raw));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {}
  }, [messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streaming, open]);

  // Open via hash anchor (e.g. QuickNav link to #halacha-chat)
  useEffect(() => {
    const handler = () => {
      if (window.location.hash === "#halacha-chat") {
        setOpen(true);
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    };
    handler();
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 200);
  }, [open]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    if (!user) {
      toast({
        title: "נדרשת התחברות",
        description: "כדי לשאול את הרב יש להתחבר תחילה",
        variant: "destructive",
      });
      return;
    }



    const newMessages: ChatMessage[] = [...messages, { role: "user", content: trimmed }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    setStreaming("");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string) ?? "";
      const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string) ?? "";
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token ?? SUPABASE_KEY;
      const res = await fetch(`${SUPABASE_URL}/functions/v1/halacha-chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ messages: newMessages }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "שגיאה בשליחת ההודעה");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assembled = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine.startsWith("data:")) continue;
          const data = trimmedLine.slice(5).trim();
          if (data === "[DONE]") continue;
          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              assembled += delta;
              setStreaming(assembled);
            }
          } catch {}
        }
      }

      setMessages((prev) => [...prev, { role: "assistant", content: assembled }]);
      setStreaming("");
    } catch (e) {
      const message = e instanceof Error ? e.message : "שגיאה לא ידועה";
      if (message !== "AbortError") {
        toast({ title: "שגיאה", description: message, variant: "destructive" });
      }
      setStreaming("");
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    send(input);
  };

  const clearChat = () => {
    setMessages([]);
    setStreaming("");
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  return (
    <>
      {/* Floating button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label={`פתח שיחה עם ${RABBI_NAME}`}
          className="fixed right-3 bottom-4 md:top-1/2 md:bottom-auto md:-translate-y-1/2 z-40 flex flex-col items-center animate-fade-in-up"
          dir="rtl"
        >
          {/* Avatar */}
          <span className="relative">
            <span className="absolute inset-0 rounded-full bg-primary/40 blur-md animate-pulse-glow" />
            <span className="relative block w-16 h-16 rounded-full bg-gradient-gold p-[3px] shadow-gold-lg hover:shadow-divine transition hover:scale-105 active:scale-95">
              <img
                src={rabbiAvatar}
                alt={RABBI_NAME}
                width={512}
                height={512}
                loading="lazy"
                className="w-full h-full rounded-full object-cover bg-card"
              />
              {/* Clear AI badge */}
              <span className="absolute -top-1 -left-1 px-1.5 h-5 min-w-[28px] rounded-full bg-emerald-500 border-2 border-background flex items-center justify-center text-[9px] font-extrabold text-white shadow-md tracking-wider">
                ✨AI
              </span>
            </span>
          </span>

          {/* Connector */}
          <span aria-hidden="true" className="w-px h-2 bg-gold/60" />

          {/* Speech bubble */}
          <span className="relative bg-primary text-primary-foreground text-[11px] font-bold px-2.5 py-1.5 rounded-2xl shadow-gold-lg whitespace-nowrap border border-gold/40">
            <span className="block leading-tight">שאל את {RABBI_NAME}</span>
            <span className="block text-[9px] opacity-90 leading-tight mt-0.5">✨ נציג AI</span>
          </span>
        </button>
      )}

      {/* Anchor for nav links */}
      <div id="halacha-chat" className="scroll-mt-24" />

      {/* Chat panel */}
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center sm:justify-end sm:p-5">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
            onClick={() => setOpen(false)}
          />
          <div className="relative w-full sm:w-[420px] sm:max-w-[420px] h-[85vh] sm:h-[640px] sm:max-h-[85vh] bg-card sm:rounded-2xl rounded-t-2xl border border-primary/30 shadow-divine flex flex-col overflow-hidden animate-fade-in-up">
            {/* Header */}
            <div className="flex items-center gap-3 p-3 border-b border-border bg-gradient-to-r from-primary/15 to-transparent">
              <div className="relative">
                <div className="w-12 h-12 rounded-full bg-gradient-gold p-[2px] shadow-gold">
                  <img
                    src={rabbiAvatar}
                    alt={RABBI_NAME}
                    width={512}
                    height={512}
                    className="w-full h-full rounded-full object-cover bg-card"
                  />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-card" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-heading font-bold text-foreground leading-tight">{RABBI_NAME}</h3>
                <p className="text-xs text-muted-foreground leading-tight">ייעוץ הלכתי חכם · זמין כעת</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="סגור"
                className="p-2 rounded-full hover:bg-muted/50 text-muted-foreground hover:text-foreground transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-background/50 to-card/50"
            >
              {messages.length === 0 && !streaming && (
                <div className="h-full flex flex-col items-center justify-center text-center px-2">
                  <img
                    src={rabbiAvatar}
                    alt={RABBI_NAME}
                    width={512}
                    height={512}
                    loading="lazy"
                    className="w-24 h-24 rounded-full mb-3 shadow-gold border-2 border-primary/40 bg-card"
                  />
                  <h4 className="font-heading font-bold text-foreground mb-1">שלום, אני {RABBI_NAME} 🌟</h4>
                  <p className="text-sm text-muted-foreground mb-1">{g("בחרי שאלה לדוגמה או כתבי שאלה משלך", "בחר שאלה לדוגמה או כתוב שאלה משלך")}</p>
                  <p className="text-xs text-rose-500/90 mb-4">ⓘ מוגבל לשאלה אחת ביום למשתמש.</p>
                  <div className="grid gap-2 w-full">
                    {SUGGESTED_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        onClick={() => send(q)}
                        className="text-right text-xs bg-card border border-primary/20 hover:border-primary/50 hover:bg-primary/5 transition rounded-lg px-3 py-2 text-foreground"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, i) => (
                <MessageBubble key={i} role={msg.role} content={msg.content} />
              ))}

              {streaming && <MessageBubble role="assistant" content={streaming} streaming />}

              {loading && !streaming && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {RABBI_NAME} חושב...
                </div>
              )}
            </div>

            {/* Input */}
            <form onSubmit={handleSubmit} className="border-t border-border p-3 bg-card">
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`שאלי את ${RABBI_NAME}...`}
                  disabled={loading}
                  className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary disabled:opacity-60"
                  dir="rtl"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="bg-gradient-gold text-foreground font-bold px-4 py-2 rounded-lg shadow-gold hover:shadow-gold-lg transition disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex items-center justify-between mt-2">
                <p className="text-[10px] text-muted-foreground">
                  ⚠️ אינו מהווה פסיקה למעשה
                </p>
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={clearChat}
                    className="text-xs text-muted-foreground hover:text-destructive transition underline"
                  >
                    נקי שיחה
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

const MessageBubble = ({
  role,
  content,
  streaming,
}: {
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
}) => {
  const isUser = role === "user";
  return (
    <div className={cn("flex gap-2", isUser ? "flex-row-reverse" : "flex-row")}>
      <div
        className={cn(
          "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center overflow-hidden",
          isUser ? "bg-secondary text-primary" : "bg-gradient-gold p-[1.5px]"
        )}
      >
        {isUser ? (
          <User className="w-4 h-4" />
        ) : (
          <img src={rabbiAvatar} alt={RABBI_NAME} className="w-full h-full rounded-full object-cover bg-card" />
        )}
      </div>
      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap",
          isUser
            ? "bg-primary/15 text-foreground rounded-tr-sm"
            : "bg-card border border-border text-foreground rounded-tl-sm"
        )}
        dir="rtl"
      >
        {content}
        {streaming && <span className="inline-block w-1.5 h-4 bg-primary ml-1 animate-pulse" />}
      </div>
    </div>
  );
};

export default HalachaChat;
