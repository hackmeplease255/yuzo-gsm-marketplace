import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Cloud, MessageCircle, Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { head, whatsapp } from "@/lib/marketplace";

export const Route = createFileRoute("/icloud-checker")({
  head: () => head("iCloud checker", "Check iCloud Find My status with TECHFIX UNLOCKER HUB."),
  component: ICloudChecker,
});

function ICloudChecker() {
  const [imei, setImei] = useState("");
  const [checked, setChecked] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChecked(true);
  }

  return (
    <div className="container page-content">
      <div className="page-intro">
        <p className="section-eyebrow">FREE ICLOUD CHECK</p>
        <h1>iCloud checker</h1>
        <p>Check Find My status before you buy or service a device.</p>
      </div>
      <div className="support-grid">
        <div className="panel">
          <div className="panel-title">
            <h3>Check a device</h3>
            <Cloud className="text-primary" size={18} />
          </div>
          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="icloud-imei">IMEI or serial number</label>
              <input
                id="icloud-imei"
                value={imei}
                onChange={(event) => setImei(event.target.value)}
                placeholder="Enter the IMEI or serial number"
                minLength={8}
                maxLength={40}
                required
              />
            </div>
            <Button type="submit" className="gold-button w-full h-11">
              <Search />
              Check iCloud status
            </Button>
          </form>
          {checked && (
            <div className="notice mt-5" role="status">
              <strong>Online iCloud check is not connected yet.</strong>
              <br />
              We did not send this IMEI anywhere. Send the details to our team on WhatsApp and we
              will check it manually.
              <div className="mt-4">
                <Button asChild className="gold-button">
                  <a
                    href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                      `Hello, I need an iCloud check for IMEI/SN: ${imei}`,
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle />
                    Send on WhatsApp
                  </a>
                </Button>
              </div>
            </div>
          )}
        </div>
        <div>
          <div className="dashboard-chart">
            <ShieldCheck size={30} className="text-gold" />
            <h2 className="text-xl mt-5">Check before you pay.</h2>
            <p className="text-xs text-on-dark/70 leading-6 my-4">
              An iCloud lock can stop activation. Check the device status before you buy a used
              phone or place an unlocking order.
            </p>
            <Button asChild className="gold-button">
              <a
                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                  "Hello, I need help with an iCloud check.",
                )}`}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle />
                Ask support
              </a>
            </Button>
            <p className="text-xs text-on-dark/70 mt-4">+255 772 940 535</p>
          </div>
          <div className="notice mt-6">
            <strong>Honest status.</strong>
            <br />
            The online checker is not available on this site yet. This page does not invent a
            result. Our team can check the device manually.
          </div>
        </div>
      </div>
    </div>
  );
}
