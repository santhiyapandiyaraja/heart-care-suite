import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  classifyNearbyFacility,
  prioritizeNearbyFacilities,
  type NearbyFacilityPriority,
} from "./emergency.functions";

describe("nearby hospital prioritization", () => {
  it("recognizes cardiology and heart-treatment specialties", () => {
    assert.equal(classifyNearbyFacility({ "healthcare:speciality": "cardiology" }), "cardiac");
    assert.equal(classifyNearbyFacility({ speciality: "heart treatment" }), "cardiac");
  });

  it("recognizes hospitals that list emergency services", () => {
    assert.equal(classifyNearbyFacility({ emergency: "yes" }), "emergency");
    assert.equal(classifyNearbyFacility({ "emergency:phone": "+1 555 0100" }), "emergency");
  });

  it("shows nearest heart-specialized hospitals ahead of general emergency hospitals", () => {
    const facilities = [
      { id: "emergency", distanceKm: 0.4, priority: "emergency" as NearbyFacilityPriority },
      { id: "heart-far", distanceKm: 4, priority: "cardiac" as NearbyFacilityPriority },
      { id: "heart-near", distanceKm: 1.2, priority: "cardiac" as NearbyFacilityPriority },
      { id: "other", distanceKm: 0.2, priority: "other" as NearbyFacilityPriority },
    ];

    assert.deepEqual(prioritizeNearbyFacilities(facilities).map(({ id }) => id), [
      "heart-near",
      "heart-far",
    ]);
  });

  it("falls back to emergency hospitals sorted by nearest distance", () => {
    const facilities = [
      { id: "emergency-far", distanceKm: 3, priority: "emergency" as NearbyFacilityPriority },
      { id: "other-near", distanceKm: 0.2, priority: "other" as NearbyFacilityPriority },
      { id: "emergency-near", distanceKm: 0.8, priority: "emergency" as NearbyFacilityPriority },
    ];

    assert.deepEqual(prioritizeNearbyFacilities(facilities).map(({ id }) => id), [
      "emergency-near",
      "emergency-far",
    ]);
  });
});