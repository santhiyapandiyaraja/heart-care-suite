import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, MapPin, Navigation, Phone, Loader2, Siren, BellRing } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth-context";
import { EMERGENCY_LINE } from "@/lib/clinic-team";
import {
  findNearbyFacilities, logEmergencyEvent, notifyNearbyFacility, type NearbyFacility,
} from "@/lib/emergency.functions";

function directionsUrl(
  facility: NearbyFacility,
  origin: { latitude: number; longitude: number } | null,
) {
  const params = new URLSearchParams({
    api: "1",
    destination: `${facility.latitude},${facility.longitude}`,
  });
  if (origin) params.set("origin", `${origin.latitude},${origin.longitude}`);
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function EmergencyAssistance() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [facilities, setFacilities] = useState<NearbyFacility[] | null>(null);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [notifying, setNotifying] = useState<string | null>(null);

  const findNearby = useServerFn(findNearbyFacilities);
  const logEvent = useServerFn(logEmergencyEvent);
  const notify = useServerFn(notifyNearbyFacility);

  const locate = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Location is not available in this browser.");
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const latitude = Number(pos.coords.latitude.toFixed(6));
        const longitude = Number(pos.coords.longitude.toFixed(6));
        setCoords({ latitude, longitude });
        try {
          const res = await findNearby({ data: { latitude, longitude } });
          if (!res.ok) {
            toast.error(res.error ?? "Could not load nearby hospital listings right now.");
            return;
          }
          setFacilities(res.facilities);
          if (res.facilities.length === 0) {
            toast.info("No nearby heart-care or emergency hospitals were found within 8 km.");
          }
        } catch {
          toast.error("Could not load nearby hospital listings from OpenStreetMap right now.");
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        setLoading(false);
        toast.error(
          err.code === err.PERMISSION_DENIED
            ? "Allow location access so we can find hospitals near you."
            : err.code === err.POSITION_UNAVAILABLE
              ? "Your current location is unavailable. Check your device location and try again."
              : "Location request timed out. Please try again.",
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  const handleNotify = async (facility: NearbyFacility) => {
    if (!coords) return;
    if (!user) return toast.error("Sign in to alert a facility with your location.");
    setNotifying(facility.id);
    const event = await logEvent({
      data: {
        ...coords,
        facilityId: facility.id,
        facilityName: facility.name,
        ...(facility.phone ? { facilityPhone: facility.phone } : {}),
        facilityDistanceKm: facility.distanceKm,
        contactStatus: "shown",
      },
    });
    if (!event.ok) {
      setNotifying(null);
      return toast.error("Could not record the alert. Call the facility directly.");
    }
    const res = await notify({
      data: { eventId: event.eventId, ...coords, ...(facility.phone ? { facilityPhone: facility.phone } : {}) },
    });
    setNotifying(null);
    if (res.status === "sent") {
      toast.success(
        res.mode === "test"
          ? `Test mode: alert prepared for ${facility.name} (not actually sent).`
          : `${facility.name} has been alerted with your location.`,
      );
    } else if (res.status === "unavailable") {
      toast.info(`${facility.name} has no listed number — use directions or call ${EMERGENCY_LINE}.`);
    } else {
      toast.error("The alert could not be delivered. Please call the facility directly.");
    }
  };

  return (
    <section id="emergency" className="mx-auto max-w-7xl px-6 py-16">
      <Card className="overflow-hidden border-medical/30 shadow-card">
        <div className="flex flex-wrap items-center gap-4 border-b border-border bg-medical/5 p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-medical/10">
            <Siren className="h-6 w-6 text-medical" />
          </div>
          <div className="min-w-[220px] flex-1">
            <h2 className="text-xl font-bold">Emergency assistance</h2>
            <p className="text-sm text-muted-foreground">
              Chest pain, breathlessness or collapse? Find the nearest hospital and alert them with your
              location in one tap.
            </p>
          </div>
          <Button asChild variant="destructive" className="gap-1.5">
            <a href={`tel:${EMERGENCY_LINE}`}>
              <Phone className="h-4 w-4" /> Emergency line
            </a>
          </Button>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={locate} disabled={loading} className="gap-1.5">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Navigation className="h-4 w-4" />}
              {facilities ? "Refresh nearby hospitals" : "Find hospitals near me"}
            </Button>
            {coords && (
              <span className="text-xs text-muted-foreground">
                Located at {coords.latitude.toFixed(3)}, {coords.longitude.toFixed(3)}
              </span>
            )}
          </div>

          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
            This tool helps you reach care faster — it is not a substitute for your local emergency
            number. If someone is unconscious or not breathing, call emergency services immediately.
          </p>

          {facilities && facilities.length > 0 && (
            <div className="grid gap-3 md:grid-cols-2">
              {facilities.map((f) => (
                <div key={f.id} className="rounded-lg border border-border p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold">{f.name}</div>
                      <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3" /> {f.distanceKm} km away
                        {` · ${f.address ?? "Address not listed"}`}
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {f.phone ? `Phone: ${f.phone}` : "Phone number not listed"}
                      </div>
                    </div>
                    <Badge variant="secondary" className="shrink-0 text-xs">{f.kind}</Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <Button asChild size="sm" variant="outline" className="gap-1">
                      <a
                        href={directionsUrl(f, coords)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Navigation className="h-3.5 w-3.5" /> Route
                      </a>
                    </Button>
                    <Button asChild size="sm" variant="outline" disabled={!f.phone} className="gap-1">
                      <a href={f.phone ? `tel:${f.phone}` : undefined}>
                        <Phone className="h-3.5 w-3.5" /> Call
                      </a>
                    </Button>
                    <Button
                      size="sm"
                      className="gap-1"
                      disabled={notifying === f.id}
                      onClick={() => handleNotify(f)}
                    >
                      {notifying === f.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <BellRing className="h-3.5 w-3.5" />
                      )}
                      Notify
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </section>
  );
}
