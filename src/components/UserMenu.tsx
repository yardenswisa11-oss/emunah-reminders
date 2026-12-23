import { Link, useLocation } from "@/lib/router-compat";
import { useAuth } from "@/hooks/useAuth";
import { useGender } from "@/hooks/useGender";
import { Button } from "@/components/ui/button";
import { LogIn, LogOut, User } from "lucide-react";

const UserMenu = () => {
  const { user, profile, signOut, loading } = useAuth();
  const { g } = useGender();
  const location = useLocation();

  if (loading) return null;

  if (!user) {
    const isShop = location.pathname.startsWith("/shop") || location.pathname.startsWith("/product") || location.pathname.startsWith("/checkout") || location.pathname.startsWith("/wishlist");
    const redirectTo = isShop ? location.pathname + location.search : "/app";
    const authHref = redirectTo === "/app" ? "/auth" : `/auth?redirect=${encodeURIComponent(redirectTo)}`;
    return (
      <Link to={authHref}>

        <Button
          size="sm"
          className="gap-1 bg-gradient-gold text-navy-deep font-bold text-xs sm:text-sm px-3 sm:px-4 h-9 shadow-gold hover:shadow-gold-lg hover:scale-105 transition-all duration-300"
        >
          <LogIn className="w-4 h-4" />
          <span className="hidden sm:inline">כניסה / הרשמה</span>
          <span className="sm:hidden">כניסה</span>
        </Button>
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <div className="flex h-9 items-center gap-1.5 bg-gradient-gold border border-gold px-2 sm:px-3 py-1.5 rounded-full shadow-gold">
        <User className="w-4 h-4 text-navy-deep" />
        <span className="hidden sm:inline text-sm font-bold text-navy-deep">
          שלום {profile?.first_name || g("משתמשת", "משתמש")}
        </span>
        <span className="sm:hidden text-xs font-bold text-navy-deep truncate max-w-[52px]">
          {profile?.first_name || g("משתמשת", "משתמש")}
        </span>
      </div>
      <Button
        size="sm"
        variant="ghost"
        onClick={signOut}
        className="h-9 w-9 px-0 sm:w-auto sm:px-3 gap-1 text-gold-light hover:text-warm-white hover:bg-gold/10"
      >
        <LogOut className="w-4 h-4" />
      </Button>
    </div>
  );
};

export default UserMenu;
