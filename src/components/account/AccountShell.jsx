import { Image } from "@/components/ui/image";
import AccountTabs from "@/components/account/AccountTabs";

const BANNER =
  "https://media.base44.com/images/public/6b22a1c9364b956ec4632c08/3256e7d8100b4f0adc12e5c10e6d0db7_generated_image.png";

export default function AccountShell({ children }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="relative overflow-hidden rounded-sm border border-border/70 bg-card">
        <div className="absolute inset-0">
          <Image src={BANNER} alt="" className="h-full w-full object-cover" fittingType="fill" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-background/40" />
        <div className="relative px-6 py-9 sm:px-8 sm:py-11">
          <p className="label-caps">Your account</p>
          <h1 className="mt-2 font-display text-3xl text-foreground sm:text-4xl">Nothing hidden</h1>
          <p className="mt-3 max-w-xl text-xs leading-relaxed text-muted-foreground">
            The numbers behind your play, a support case you can follow from open to resolved, and
            controls that stay yours whatever the house would prefer.
          </p>
        </div>
      </div>

      <div className="mt-6">
        <AccountTabs />
      </div>

      <div className="mt-8">{children}</div>
    </div>
  );
}