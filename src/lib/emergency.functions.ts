import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface NearbyFacility {
  id: string;
  name: string;
  kind: string;
  phone: string | null;
  distanceKm: number;
  latitude: number;
  longitude: number;
  address: string | null;
}

const Coords = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(s)) * 100) / 100;
}

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export type NearbyFacilityPriority = "cardiac" | "emergency" | "other";

export function classifyNearbyFacility(tags: Record<string, string>): NearbyFacilityPriority {
  const specialtyDetails = Object.entries(tags)
    .filter(([key]) => /special|department|service|description|name/i.test(key))
    .map(([, value]) => value)
    .join(" ")
    .toLowerCase();

  if (/cardiolog|cardiac|heart|coronary|cardiothoracic/.test(specialtyDetails)) {
    return "cardiac";
  }

  const emergencyDetails = [
    tags.emergency,
    tags["emergency:department"],
    tags["emergency:phone"],
    tags["healthcare:emergency"],
    tags["emergency_service"],
  ];
  if (
    emergencyDetails.some((value) => {
      const normalized = value?.trim().toLowerCase();
      return normalized !== undefined && normalized !== "" && !["no", "none", "false", "0"].includes(normalized);
    })
  ) {
    return "emergency";
  }

  return "other";
}

export function prioritizeNearbyFacilities<T extends { distanceKm: number; priority: NearbyFacilityPriority }>(
  facilities: T[],
): T[] {
  const cardiacFacilities = facilities.filter((facility) => facility.priority === "cardiac");
  const prioritized = cardiacFacilities.length
    ? cardiacFacilities
    : facilities.filter((facility) => facility.priority === "emergency");

  return [...prioritized].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 12);
}

/** Real nearby hospitals from OpenStreetMap (Overpass). No API key required. */
export const findNearbyFacilities = createServerFn({ method: "POST" })
  .inputValidator((input: { latitude: number; longitude: number; radiusMeters?: number }) =>
    Coords.extend({ radiusMeters: z.number().min(1000).max(25000).optional() }).parse(input),
  )
  .handler(async ({ data }): Promise<{ ok: boolean; facilities: NearbyFacility[]; error?: string }> => {
    const radius = data.radiusMeters ?? 8000;
    const query = `[out:json][timeout:20];(
      nwr["amenity"~"^(hospital|clinic|doctors)$"](around:${radius},${data.latitude},${data.longitude});
      nwr["healthcare"~"^(hospital|clinic|doctor|centre|specialist|emergency)$"](around:${radius},${data.latitude},${data.longitude});
    );out center 80;`;

    try {
      const res = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          accept: "application/json",
          "user-agent": "HeartCare hospital search",
        },
        body: new URLSearchParams({ data: query }),
      });
      if (!res.ok) throw new Error(`overpass ${res.status}`);
      const json = (await res.json()) as { elements?: OverpassElement[] };
      const origin = { lat: data.latitude, lon: data.longitude };

      const candidates = (json.elements ?? [])
        .map((el): (NearbyFacility & { priority: NearbyFacilityPriority }) | null => {
          const lat = el.lat ?? el.center?.lat;
          const lon = el.lon ?? el.center?.lon;
          if (lat === undefined || lon === undefined) return null;
          const tags = el.tags ?? {};
          const address = [
            tags["addr:full"],
            [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" "),
            tags["addr:suburb"],
            tags["addr:city"] ?? tags["addr:town"] ?? tags["addr:village"],
            tags["addr:state"],
            tags["addr:postcode"],
          ]
            .filter(Boolean)
            .join(", ");
          return {
            id: `${el.type}/${el.id}`,
            name: tags["name"] ?? "Unnamed medical facility",
            kind: tags["amenity"] === "clinic" || tags["healthcare"] === "clinic" ? "Clinic" : "Hospital",
            phone: tags["phone"] ?? tags["contact:phone"] ?? tags["emergency:phone"] ?? null,
            distanceKm: haversineKm(origin, { lat, lon }),
            latitude: lat,
            longitude: lon,
            address: address || null,
            priority: classifyNearbyFacility(tags),
          };
        })
        .filter((facility): facility is NearbyFacility & { priority: NearbyFacilityPriority } => facility !== null);

      const facilities = prioritizeNearbyFacilities(candidates).map(({ priority: _priority, ...facility }) => facility);

      return { ok: true, facilities };
    } catch (err) {
      console.error("overpass lookup failed", err);
      return { ok: false, facilities: [], error: "Could not load nearby hospital listings from OpenStreetMap right now." };
    }
  });

export const logEmergencyEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      latitude: number;
      longitude: number;
      facilityId?: string;
      facilityName?: string;
      facilityPhone?: string;
      facilityDistanceKm?: number;
      contactStatus?: "shown" | "dialled";
    }) =>
      Coords.extend({
        facilityId: z.string().max(80).optional(),
        facilityName: z.string().max(160).optional(),
        facilityPhone: z.string().max(40).optional(),
        facilityDistanceKm: z.number().min(0).max(1000).optional(),
        contactStatus: z.enum(["shown", "dialled"]).optional(),
      }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("emergency_events")
      .insert({
        patient_id: context.userId,
        latitude: data.latitude,
        longitude: data.longitude,
        facility_id: data.facilityId ?? null,
        facility_name: data.facilityName ?? null,
        facility_phone: data.facilityPhone ?? null,
        facility_distance_km: data.facilityDistanceKm ?? null,
        contact_status: data.contactStatus ?? "shown",
      })
      .select("id")
      .single();
    if (error) {
      console.error("emergency log failed", error);
      return { ok: false as const };
    }
    return { ok: true as const, eventId: row.id };
  });

/**
 * "Notify nearby facility" — sends the patient's location and risk level to the
 * facility by SMS when a number is on file, otherwise reports it as
 * unavailable so the UI can fall back to tap-to-dial.
 */
export const notifyNearbyFacility = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { eventId: string; facilityPhone?: string; latitude: number; longitude: number }) =>
      Coords.extend({
        eventId: z.string().uuid(),
        facilityPhone: z.string().max(40).optional(),
      }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const rt = await import("./heartcare-runtime.server");

    const { data: profile } = await context.supabase
      .from("profiles")
      .select("full_name")
      .eq("id", context.userId)
      .maybeSingle();
    const { data: prediction } = await context.supabase
      .from("predictions")
      .select("risk_level")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const phone = data.facilityPhone ? rt.normalisePhone(data.facilityPhone) : null;
    const mapLink = `https://www.openstreetmap.org/?mlat=${data.latitude}&mlon=${data.longitude}#map=17/${data.latitude}/${data.longitude}`;
    const message =
      `HeartCare emergency alert: ${profile?.full_name || "A patient"} needs urgent cardiac assistance` +
      `${prediction?.risk_level ? ` (AI risk: ${prediction.risk_level})` : ""}. Location: ${mapLink}`;

    let status: "sent" | "unavailable" | "failed" = "unavailable";
    if (phone && rt.resolveMode() === "real") {
      status = (await rt.exotelSendSms({ to: phone, body: message })) ? "sent" : "failed";
    } else if (phone) {
      status = "sent"; // TEST MODE: alert simulated, no SMS dispatched.
    }

    await context.supabase
      .from("emergency_events")
      .update({ notification_status: status })
      .eq("id", data.eventId)
      .eq("patient_id", context.userId);

    return { ok: status !== "failed", status, mode: rt.resolveMode(), message };
  });
