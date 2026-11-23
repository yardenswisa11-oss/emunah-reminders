import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import MetaPixelRoutes from "@/components/MetaPixelRoutes";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { lazy, Suspense, useLayoutEffect } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { useCartSync } from "@/hooks/useCartSync";
import { usePwaInstallTracker } from "@/hooks/usePwaInstallTracker";
const Index = lazy(() => import("./pages/Index.tsx"));
const Auth = lazy(() => import("./pages/Auth.tsx"));
const ResetPassword = lazy(() => import("./pages/ResetPassword.tsx"));
const Terms = lazy(() => import("./pages/Terms.tsx"));
const Privacy = lazy(() => import("./pages/Privacy.tsx"));
const Accessibility = lazy(() => import("./pages/Accessibility.tsx"));
const Returns = lazy(() => import("./pages/Returns.tsx"));

const Admin = lazy(() => import("./pages/Admin.tsx"));
const AdminProducts = lazy(() => import("./pages/AdminProducts.tsx"));
const AdminCategories = lazy(() => import("./pages/AdminCategories.tsx"));
const AdminLogin = lazy(() => import("./pages/AdminLogin.tsx"));
const AdminUsers = lazy(() => import("./pages/AdminUsers.tsx"));
const AdminOrders = lazy(() => import("./pages/AdminOrders.tsx"));
const AdminGiftCards = lazy(() => import("./pages/AdminGiftCards.tsx"));
const AdminClub = lazy(() => import("./pages/AdminClub.tsx"));
const AdminShipping = lazy(() => import("./pages/AdminShipping.tsx"));
const Shop = lazy(() => import("./pages/Shop.tsx"));
const ProductDetail = lazy(() => import("./pages/ProductDetail.tsx"));
const About = lazy(() => import("./pages/About.tsx"));
const Wishlist = lazy(() => import("./pages/Wishlist.tsx"));
const Checkout = lazy(() => import("./pages/Checkout.tsx"));
const OrderSuccess = lazy(() => import("./pages/OrderSuccess.tsx"));
const GiftCard = lazy(() => import("./pages/GiftCard.tsx"));
const Club = lazy(() => import("./pages/Club.tsx"));
const Parasha = lazy(() => import("./pages/Parasha.tsx"));
const Giveaway = lazy(() => import("./pages/Giveaway.tsx"));
const DailyScarves = lazy(() => import("./pages/DailyScarves.tsx"));
const Giving = lazy(() => import("./pages/Giving.tsx"));
const AdminGiving = lazy(() => import("./pages/AdminGiving.tsx"));
const DecryptCard = lazy(() => import("./pages/DecryptCard.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));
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
      <MetaPixelRoutes />
      {/* Each page loads only when visited, so shoppers don't download the admin/app code */}
      <Suspense fallback={<div className="min-h-screen bg-background" aria-busy="true" />}>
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
        <Route path="/admin/giving" element={<AdminGiving />} />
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
        <Route path="/giving" element={<Giving />} />
        {/* old share links */}
        <Route path="/shop.html" element={<Navigate to="/shop" replace />} />
        <Route path="/decrypt-card" element={<DecryptCard />} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
      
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
