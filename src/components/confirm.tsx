import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/**
 * تأكيد داخل الصفحة بدل window.confirm.
 * المتصفحات اللي جوه تطبيق (webview) بتلغي confirm من غير ما تقول،
 * فالزر يبان إنه مش شغال. الشيت ده بيشتغل في كل حتة.
 */
type Request = {
  message: string;
  confirmLabel: string;
  tone: "danger" | "primary";
  resolve: (value: boolean) => void;
};

let push: ((r: Request) => void) | null = null;

export function confirmAction(
  message: string,
  opts: { confirmLabel?: string; tone?: "danger" | "primary" } = {},
): Promise<boolean> {
  const confirmLabel = opts.confirmLabel ?? "تمام";
  const tone = opts.tone ?? "danger";
  return new Promise<boolean>((resolve) => {
    if (!push) {
      resolve(window.confirm(message));
      return;
    }
    push({ message, confirmLabel, tone, resolve });
  });
}

export function ConfirmHost() {
  const [req, setReq] = useState<Request | null>(null);

  useEffect(() => {
    push = (r) => setReq(r);
    return () => {
      push = null;
    };
  }, []);

  const answer = (value: boolean) => {
    req?.resolve(value);
    setReq(null);
  };

  return (
    <Dialog open={!!req} onOpenChange={(open) => !open && answer(false)}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-right text-[15px] font-extrabold">متأكد؟</DialogTitle>
        </DialogHeader>
        <p className="text-right text-[13px] leading-relaxed text-muted-foreground">{req?.message}</p>
        <div className="mt-1 flex gap-2">
          <Button
            variant={req?.tone === "primary" ? "hero" : "destructive"}
            className="h-11 flex-1 rounded-xl text-[14px] font-bold"
            onClick={() => answer(true)}
          >
            {req?.confirmLabel ?? "تمام"}
          </Button>
          <Button variant="outline" className="h-11 rounded-xl px-4 text-[13px] font-bold" onClick={() => answer(false)}>
            رجوع
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
