import ShopHeader from "@/components/shop/ShopHeader";
import ClubEmailRegistration from "@/components/shop/ClubEmailRegistration";

// No personal area: the club page is the email signup; the coupon arrives in the welcome email.
const Club = () => (
  <div className="min-h-screen bg-background">
    <ShopHeader />
    <ClubEmailRegistration />
  </div>
);

export default Club;
