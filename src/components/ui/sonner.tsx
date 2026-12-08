import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Toaster as Sonner, toast, useSonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();
  // The notifications layer joins the page only once a real toast is sent;
  // sonner replays active toasts to a late-mounted Toaster, so none is lost.
  const { toasts } = useSonner();
  const [used, setUsed] = useState(false);
  useEffect(() => { if (toasts.length > 0) setUsed(true); }, [toasts.length]);
  if (!used) return null;

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
