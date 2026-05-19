import { useAuth } from "@/hooks/useAuth";
import KisuiRoshBanner from "@/components/KisuiRoshBanner";

const PersonalizedBanner = () => {
  const { profile } = useAuth();
  if (profile?.gender === "male") return null;
  return <KisuiRoshBanner showImage={profile?.gender === "female"} />;
};

export default PersonalizedBanner;
