import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Send, Sparkles, Loader2, ScrollText, User } from "lucide-react";
import { toast } from "@/hooks/use-toast";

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

const HalachaChat = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Load history from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setMessages(JSON.parse(raw));
    } catch {}
  }, []);

  // Persist
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {}
  }, [messages]);

  // Scroll to bottom on new content
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streaming]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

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
      const res = await fetch(`${SUPABASE_URL}/functions/v1/halacha-chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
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

        // Parse SSE lines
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
    <section id="halacha-chat" className="py-12 px-4 bg-gradient-to-b from-primary/10 via-background to-card/30 border-y-2 border-primary/30">
      <div className="container max-w-3xl mx-auto">
        <div className="text-center mb-6">
          <span className="inline-block text-xs sm:text-sm font-bold tracking-wider uppercase text-foreground bg-gradient-gold px-4 py-1.5 rounded-full mb-4 shadow-gold">
            ✨ הלב של האפליקציה — ייעוץ הלכתי חכם
          </span>
          <h2 className="text-4xl md:text-5xl font-heading font-bold text-gradient-gold mb-3 leading-tight">
            💬 שאלי כל שאלה בהלכה
          </h2>
          <p className="text-base sm:text-lg text-foreground max-w-xl mx-auto font-medium">
            תשובות מיידיות עם מקורות מהשולחן ערוך והפוסקים — בלי להתבייש, בכל שעה ✨
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            לפסיקה למעשה — תמיד פני לרב מוסמך
          </p>
        </div>

        <Card className="border-primary/30 shadow-gold-lg overflow-hidden bg-card">
          {/* Messages area */}
          <div
            ref={scrollRef}
            className="h-[420px] overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-background/50 to-card/50"
          >
            {messages.length === 0 && !streaming && (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <div className="w-16 h-16 rounded-full bg-gradient-gold flex items-center justify-center mb-4 shadow-gold">
                  <ScrollText className="w-8 h-8 text-foreground" />
                </div>
                <h3 className="font-heading font-bold text-foreground mb-2">ברוכה הבאה!</h3>
                <p className="text-sm text-muted-foreground mb-4">בחרי שאלה לדוגמה או כתבי שאלה משלך</p>
                <div className="grid sm:grid-cols-2 gap-2 w-full max-w-md">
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
                חושב...
              </div>
            )}
          </div>

          {/* Input area */}
          <form onSubmit={handleSubmit} className="border-t border-border p-3 bg-card">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="שאלי שאלה בהלכה..."
                disabled={loading}
                className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary disabled:opacity-60"
                dir="rtl"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="bg-gradient-gold text-foreground font-bold px-4 py-2 rounded-lg shadow-gold hover:shadow-gold-lg transition disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span className="hidden sm:inline">שלחי</span>
              </button>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={clearChat}
                className="mt-2 text-xs text-muted-foreground hover:text-destructive transition underline"
              >
                נקי שיחה
              </button>
            )}
          </form>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-4">
          ⚠️ התשובות נוצרות על ידי בינה מלאכותית ואינן מהוות פסיקת הלכה. לפסיקה למעשה התייעצי תמיד עם רב מוסמך.
        </p>
      </div>
    </section>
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
    <div className={`flex gap-2 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      <div
        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
          isUser ? "bg-secondary text-primary" : "bg-gradient-gold text-foreground"
        }`}
      >
        {isUser ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
      </div>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
          isUser
            ? "bg-primary/15 text-foreground rounded-tr-sm"
            : "bg-card border border-border text-foreground rounded-tl-sm"
        }`}
        dir="rtl"
      >
        {content}
        {streaming && <span className="inline-block w-1.5 h-4 bg-primary ml-1 animate-pulse" />}
      </div>
    </div>
  );
};

export default HalachaChat;
