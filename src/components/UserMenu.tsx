import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { LogIn, LogOut, User } from "lucide-react";

const UserMenu = () => {
  const { user, profile, signOut, loading } = useAuth();

  if (loading) return null;

  if (!user) {
    return (
      <Link to="/auth">
        <Button size="sm" variant="outline" className="gap-2 border-primary/40">
          <LogIn className="w-4 h-4" />
          כניסה
        </Button>
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2 bg-primary/10 px-3 py-1.5 rounded-full">
        <User className="w-4 h-4 text-secondary" />
        <span className="text-sm font-medium text-secondary">
          שלום {profile?.first_name || "משתמשת"}
        </span>
      </div>
      <Button size="sm" variant="ghost" onClick={signOut} className="gap-1">
        <LogOut className="w-4 h-4" />
      </Button>
    </div>
  );
};

export default UserMenu;
