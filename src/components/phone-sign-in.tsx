import { ArrowLeft } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PreviewNotice } from "@/components/preview-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";

/** The phone number and one-time code screens. No code is sent until a text message service is connected. */
export function PhoneSignIn({ onBack }: { onBack: () => void }) {
  const [phone, setPhone] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [code, setCode] = useState("");
  const digits = phone.replace(/\D/g, "");

  return (
    <div>
      <h1 className="text-2xl font-bold">{step === "phone" ? "Sign in with your phone" : "Enter the code"}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {step === "phone" ? "We'll text you a 6-digit code." : `Sent to +91 ${digits}.`}
      </p>
      <div className="mt-4">
        <PreviewNotice text="Sample preview: phone sign-in isn't switched on yet, so no code is sent. Please use email or Google." />
      </div>

      {step === "phone" ? (
        <form
          className="space-y-4"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            setStep("code");
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="phone">Mobile number</Label>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
              <span className="flex h-11 items-center rounded-md border border-input px-3 text-sm text-muted-foreground">+91</span>
              <Input
                id="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="98765 43210"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="h-11"
              />
            </div>
          </div>
          <Button type="submit" disabled={digits.length !== 10} className="h-11 w-full rounded-full bg-brand-gradient text-base">
            Send code
          </Button>
        </form>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            toast.error("Phone sign-in isn't switched on yet. Please use email or Google.");
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="otp">6-digit code</Label>
            <InputOTP id="otp" maxLength={6} value={code} onChange={setCode} containerClassName="justify-between">
              <InputOTPGroup className="w-full justify-between gap-1.5">
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <InputOTPSlot key={index} index={index} className="size-11 rounded-md border" />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <Button type="submit" disabled={code.length !== 6} className="h-11 w-full rounded-full bg-brand-gradient text-base">
            Verify and continue
          </Button>
          <button
            type="button"
            className="block w-full cursor-pointer text-center text-xs font-medium text-primary hover:underline"
            onClick={() => {
              setCode("");
              setStep("phone");
            }}
          >
            Change number
          </button>
        </form>
      )}

      <button
        type="button"
        className="mt-6 flex w-full cursor-pointer items-center justify-center gap-1 text-sm font-semibold text-primary hover:underline"
        onClick={onBack}
      >
        <ArrowLeft className="size-4" /> Use email or Google instead
      </button>
    </div>
  );
}
