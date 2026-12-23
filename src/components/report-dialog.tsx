import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { reportContent } from "@/lib/api";
import { REPORT_REASONS } from "@/lib/rules";

export function ReportDialog({
  open,
  onOpenChange,
  targetType,
  targetId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetType: "video" | "post" | "comment" | "user" | "call";
  targetId: string;
}) {
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const report = useMutation({
    mutationFn: () => reportContent(targetType, targetId, reason, details),
    onSuccess: () => {
      toast.success("Report sent. Our moderators will review it.");
      setDetails("");
      onOpenChange(false);
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Report this {targetType === "user" ? "profile" : targetType}</DialogTitle>
          <DialogDescription>Tell us what's wrong. Reports are private.</DialogDescription>
        </DialogHeader>
        <RadioGroup value={reason} onValueChange={setReason} className="gap-3">
          {REPORT_REASONS.map((item) => (
            <div key={item} className="flex items-center gap-3">
              <RadioGroupItem value={item} id={`reason-${item}`} />
              <Label htmlFor={`reason-${item}`}>{item}</Label>
            </div>
          ))}
        </RadioGroup>
        <div className="space-y-2">
          <Label htmlFor="report-details">More detail (optional)</Label>
          <Textarea
            id="report-details"
            value={details}
            maxLength={1000}
            onChange={(event) => setDetails(event.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={report.isPending} onClick={() => report.mutate()}>
            {report.isPending ? "Sending…" : "Send report"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
