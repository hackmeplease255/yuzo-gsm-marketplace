import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RevealSection } from "../RevealSection";

/** Closing support call-to-action below the latest services grid. */
export function SupportCta() {
  return (
    <RevealSection className="container pb-10">
      <div className="notice flex flex-wrap items-center justify-between gap-4">
        <span className="flex items-center gap-3">
          <CheckCircle2 size={20} />
          <span>
            <strong>SMART GSM SOLUTIONS. FAST RESULTS.</strong>
            <br />
            The right tools, backed by people who understand your work.
          </span>
        </span>
        <Button asChild size="sm" className="gold-button">
          <Link to="/support">
            Talk to our team
            <ArrowRight />
          </Link>
        </Button>
      </div>
    </RevealSection>
  );
}
