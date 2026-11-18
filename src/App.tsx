import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useLayoutEffect } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { useCartSync } from "@/hooks/useCartSync";
import { usePwaInstallTracker } from "@/hooks/usePwaInstallTracker";
import Index from "./pages/Index.tsx";
import Auth from "./pages/Auth.tsx";
import ResetPassword from "./pages/ResetPassword.tsx";
import Terms from "./pages/Terms.tsx";
import Privacy from "./pages/Privacy.tsx";
import Accessibility from "./pages/Accessibility.tsx";
import Returns from "./pages/Returns.tsx";

import Admin from "./pages/Admin.tsx";
import AdminProducts from "./pages/AdminProducts.tsx";
import AdminCategories from "./pages/AdminCategories.tsx";
import AdminLogin from "./pages/AdminLogin.tsx";
import AdminUsers from "./pages/AdminUsers.tsx";
import AdminOrders from "./pages/AdminOrders.tsx";
import AdminGiftCards from "./pages/AdminGiftCards.tsx";
import AdminClub from "./pages/AdminClub.tsx";
import AdminShipping from "./pages/AdminShipping.tsx";
import Shop from "./pages/Shop.tsx";
import ProductDetail from "./pages/ProductDetail.tsx";
import About from "./pages/About.tsx";
import Wishlist from "./pages/Wishlist.tsx";
import Checkout from "./pages/Checkout.tsx";
import OrderSuccess from "./pages/OrderSuccess.tsx";
import GiftCard from "./pages/GiftCard.tsx";
import Club from "./pages/Club.tsx";
import Parasha from "./pages/Parasha.tsx";
import Giveaway from "./pages/Giveaway.tsx";
import DailyScarves from "./pages/DailyScarves.tsx";
import DecryptCard from "./pages/DecryptCard.tsx";
import NotFound from "./pages/NotFound.tsx";
import FeedbackButton from "./components/FeedbackButton";
import ScrollToTopButton from "./components/ScrollToTopButton";
import AccessibilityButton from "./components/AccessibilityButton";
import GenderSelectDialog from "./components/GenderSelectDialog";
import FloatingCartButton from "./components/shop/FloatingCartButton";


const queryClient = new QueryClient();

const ScrollToTopOnRouteChange = () => {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    if (hash) return;
    // Temporarily disable smooth scroll so route change jumps instantly to top
    const html = document.documentElement;
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    html.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo(0, 0);
    // Restore on next frame
    requestAnimationFrame(() => {
      html.style.scrollBehavior = prev;
    });
  }, [pathname, hash]);

  return null;
};

const AppInner = () => {
  useCartSync();
  usePwaInstallTracker();
  return (
    <>
      <ScrollToTopOnRouteChange />
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/app" element={<Index />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/accessibility" element={<Accessibility />} />
        <Route path="/returns" element={<Returns />} />
        
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/admin/products" element={<AdminProducts />} />
        <Route path="/admin/categories" element={<AdminCategories />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/orders" element={<AdminOrders />} />
        <Route path="/admin/gift-cards" element={<AdminGiftCards />} />
        <Route path="/admin/club" element={<AdminClub />} />
        <Route path="/admin/shipping" element={<AdminShipping />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:handle" element={<ProductDetail />} />
        <Route path="/about" element={<About />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order-success" element={<OrderSuccess />} />
        <Route path="/gift-card" element={<GiftCard />} />
        <Route path="/club" element={<Club />} />
        <Route path="/parasha" element={<Parasha />} />
        <Route path="/giveaway" element={<Giveaway />} />
        <Route path="/win" element={<Giveaway />} />
        <Route path="/daily" element={<DailyScarves />} />
        {/* old share links */}
        <Route path="/shop.html" element={<Navigate to="/shop" replace />} />
        <Route path="/decrypt-card" element={<DecryptCard />} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      
      <ScrollToTopButton />
      <AccessibilityButton />
      <GenderSelectDialog />
      <FloatingCartButton />
      
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <AppInner />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
