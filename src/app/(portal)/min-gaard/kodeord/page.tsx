import {redirect} from "next/navigation";
import {requireUser} from "@/lib/portal/auth";
export default async function PasswordPage() {
  await requireUser();
  redirect("/min-gaard/oplysninger#kodeord");
}
