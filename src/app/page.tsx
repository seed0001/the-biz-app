export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function Home() {
  const business = await prisma.business.findFirst();
  if (business?.onboarded) {
    redirect("/dashboard");
  }
  redirect("/onboarding");
}
