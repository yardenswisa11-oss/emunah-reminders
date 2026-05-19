import { useAuth } from "@/hooks/useAuth";
import KisuiRoshBanner from "@/components/KisuiRoshBanner";
import TzitzitBanner from "@/components/TzitzitBanner";

const PersonalizedBanner = () => {
  const { profile } = useAuth();
  if (profile?.gender === "male") return <TzitzitBanner />;
  return <KisuiRoshBanner showImage={profile?.gender === "female"} />;
};

export default PersonalizedBanner;
