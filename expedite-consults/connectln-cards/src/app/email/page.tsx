import { GREETING_CARDS } from "@/lib/seed";
import { getInvitations } from "@/lib/storage";
import { EmailStudioClient } from "@/components/EmailStudioClient";

export const dynamic = "force-dynamic";

export default async function EmailHubPage() {
  const invitations = await getInvitations();
  return <EmailStudioClient cards={GREETING_CARDS} invitations={invitations} />;
}
