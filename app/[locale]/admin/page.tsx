import { redirectLocalized } from "@/lib/i18nRedirect";

export default async function AdminPage() {
  return redirectLocalized("/admin/users");
}
