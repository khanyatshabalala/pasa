import { useRef, useState } from "react";
import HCaptcha from "@hcaptcha/react-hcaptcha";
import { api, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, CheckCircle2 } from "lucide-react";

const PROVINCES = [
  "Western Cape",
  "Gauteng",
  "KwaZulu-Natal",
  "Eastern Cape",
  "Free State",
  "Limpopo",
  "Mpumalanga",
  "Northern Cape",
  "North West",
];

const ROLES = [
  { value: "principal", label: "Principal" },
  { value: "school_admin", label: "School Administrator" },
  { value: "governing_body", label: "Governing Body Member" },
  { value: "teacher", label: "Teacher" },
];

export function SchoolRegistrationForm({ onClose }: { onClose?: () => void }) {
  const captchaRef = useRef<HCaptcha | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [province, setProvince] = useState("");
  const [role, setRole] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaError, setCaptchaError] = useState("");
  const captchaSiteKey = import.meta.env.VITE_HCAPTCHA_SITE_KEY;

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);

    if (!province) return toast.error("Please select a province");
    if (!role) return toast.error("Please select your role");
    if (!captchaToken) {
      setCaptchaError("Complete the hCaptcha challenge before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post(
        "/api/v1/school-requests",
        {
          schoolName: fd.get("school_name"),
          province,
          district: fd.get("district"),
          contactName: fd.get("contact_name"),
          contactRole: role,
          contactEmail: fd.get("contact_email"),
          contactPhone: fd.get("contact_phone") || null,
          message: fd.get("message") || null,
          captchaToken,
        },
        { skipAuth: true },
      );
      setSubmitted(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        toast.error(err.message);
      } else if (err instanceof ApiError && err.status === 503) {
        toast.error("Verification is temporarily unavailable. Please contact PASA on WhatsApp.");
      } else {
        toast.error("The challenge could not be verified. Please complete it again.");
      }
      setCaptchaToken("");
      captchaRef.current?.resetCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="text-center py-8">
        <CheckCircle2 className="size-12 text-green-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">Request submitted!</h3>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          Thank you. We'll review your request and reach out to you shortly to get your school set
          up on PASA.
        </p>
        {onClose && (
          <Button className="mt-6" onClick={onClose}>
            Close
          </Button>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Label htmlFor="school_name">
            School name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="school_name"
            name="school_name"
            required
            placeholder="e.g. Westridge High School"
          />
        </div>

        <div>
          <Label>
            Province <span className="text-destructive">*</span>
          </Label>
          <Select value={province} onValueChange={setProvince}>
            <SelectTrigger>
              <SelectValue placeholder="Select province" />
            </SelectTrigger>
            <SelectContent>
              {PROVINCES.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="district">
            District <span className="text-destructive">*</span>
          </Label>
          <Input id="district" name="district" required placeholder="e.g. Metro South" />
        </div>

        <div>
          <Label htmlFor="contact_name">
            Your name <span className="text-destructive">*</span>
          </Label>
          <Input id="contact_name" name="contact_name" required placeholder="Full name" />
        </div>

        <div>
          <Label>
            Your role <span className="text-destructive">*</span>
          </Label>
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger>
              <SelectValue placeholder="Select role" />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="contact_email">
            Email address <span className="text-destructive">*</span>
          </Label>
          <Input
            id="contact_email"
            name="contact_email"
            type="email"
            required
            placeholder="school@example.co.za"
          />
        </div>

        <div>
          <Label htmlFor="contact_phone">
            Phone number{" "}
            <span className="text-muted-foreground/60 text-xs font-normal">(optional)</span>
          </Label>
          <Input
            id="contact_phone"
            name="contact_phone"
            type="tel"
            placeholder="e.g. 021 123 4567"
          />
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="message">
            Anything else?{" "}
            <span className="text-muted-foreground/60 text-xs font-normal">(optional)</span>
          </Label>
          <Textarea
            id="message"
            name="message"
            rows={3}
            placeholder="Tell us about your school — learner count, any specific needs, etc."
          />
        </div>
      </div>

      {captchaSiteKey ? (
        <div className="space-y-2">
          <div
            role="group"
            aria-label="Human verification"
            aria-describedby="captcha-help captcha-error"
            className="min-h-16"
          >
            <HCaptcha
              ref={captchaRef}
              sitekey={captchaSiteKey}
              tabIndex={0}
              onVerify={(token) => {
                setCaptchaToken(token);
                setCaptchaError("");
              }}
              onExpire={() => {
                setCaptchaToken("");
                setCaptchaError("The challenge expired. Please complete it again.");
              }}
              onError={() => {
                setCaptchaToken("");
                setCaptchaError(
                  "The challenge could not load. Please try again or contact us on WhatsApp.",
                );
              }}
            />
          </div>
          <p id="captcha-help" className="text-xs text-muted-foreground">
            Complete hCaptcha to submit. If needed, choose its audio challenge using the
            accessibility controls. hCaptcha processes this verification; see its{" "}
            <a
              href="https://www.hcaptcha.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              privacy policy
            </a>
            .
          </p>
          <p
            id="captcha-error"
            role="status"
            aria-live="polite"
            className="text-sm text-destructive"
          >
            {captchaError}
          </p>
        </div>
      ) : (
        <p role="status" className="text-sm text-destructive">
          Online verification is not configured. Please contact PASA on WhatsApp to submit your
          request.
        </p>
      )}

      <p className="text-sm text-muted-foreground">
        Need help or cannot complete the challenge?{" "}
        <a
          href="https://wa.me/27603226225?text=I%20need%20help%20with%20the%20PASA%20school%20registration%20form."
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Message PASA on WhatsApp at 060 322 6225"
          className="font-medium text-accent underline underline-offset-2"
        >
          WhatsApp PASA at 060 322 6225
        </a>
      </p>

      <Button
        type="submit"
        disabled={submitting || !captchaSiteKey || !captchaToken}
        className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
      >
        {submitting ? (
          <>
            <Loader2 className="size-4 mr-2 animate-spin" />
            Submitting…
          </>
        ) : (
          "Submit request"
        )}
      </Button>
    </form>
  );
}
