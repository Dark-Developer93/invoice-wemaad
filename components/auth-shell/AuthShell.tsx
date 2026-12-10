import { LocaleSwitcher } from "@/components/locale-switcher/LocaleSwitcher";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen bg-background">
      <div className="absolute inset-0 -z-10 opacity-40 bg-[linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)] bg-[size:4rem_4rem]" />
      <div className="flex justify-end p-4">
        <LocaleSwitcher />
      </div>
      <div className="flex min-h-[calc(100vh-4rem)] w-full items-center justify-center px-4 pb-16">
        {children}
      </div>
    </div>
  );
}
