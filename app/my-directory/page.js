import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import MyDirectory from "@/components/MyDirectory";
export const dynamic = "force-dynamic";
export default async function MyDirectoryPage(){const user=await getCurrentUser();if(!user)redirect("/login?next=/my-directory");const contacts=await prisma.userContact.findMany({where:{userId:user.id},orderBy:{createdAt:"desc"}});return <><h1 className="text-2xl font-semibold mb-6">My Directory</h1><MyDirectory initialContacts={contacts}/></>}
