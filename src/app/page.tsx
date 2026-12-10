import { getSession } from "@/lib/auth";
import SplashClient from "./splash-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSession();
  return <SplashClient hasSession={!!session} />;
}
