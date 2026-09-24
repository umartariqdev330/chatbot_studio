import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/States";
import { BotIcon } from "@/components/ui/icons";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16">
      <EmptyState
        icon={<BotIcon className="size-6" />}
        title="Page not found"
        description="The page you were looking for does not exist."
        action={<ButtonLink href="/dashboard">Back to dashboard</ButtonLink>}
      />
    </div>
  );
}
