import type { Metadata } from "next";

import { ProfileView } from "@/components/auth/profile-view";

export const metadata: Metadata = {
  title: "Profile",
  description: "Your PixelMart account details.",
};

export default function ProfilePage(): React.JSX.Element {
  return <ProfileView />;
}
