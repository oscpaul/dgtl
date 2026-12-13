import React, { useEffect, useRef, useState } from "react";
import { View, Text } from "react-native";
import * as Location from "expo-location";

const REGION = { latitude: 41.8995, longitude: -87.9403, radius: 200 };

function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export default function MockCheck() {
  const [lines, setLines] = useState<string[]>([]);
  const lastRef = useRef<{ lat: number; lon: number } | null>(null);
  const insideRef = useRef<boolean | null>(null);

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;

    (async () => {
      const p = await Location.requestForegroundPermissionsAsync();
      if (p.status !== "granted") return;

      sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 10 },
        (loc) => {
          const lat = loc.coords.latitude;
          const lon = loc.coords.longitude;

          // Under 10 m from the last printed spot: print nothing
          const last = lastRef.current;
          if (last && distanceMeters(last.lat, last.lon, lat, lon) < 10) return;
          lastRef.current = { lat, lon };

          const inside =
            distanceMeters(lat, lon, REGION.latitude, REGION.longitude) <= REGION.radius;

          let label = "MOVED";
          if (insideRef.current !== null && inside !== insideRef.current) {
            label = inside ? "ENTER" : "EXIT";
          }
          insideRef.current = inside;

          const source = loc.mocked === true ? "MOCK" : "REAL";
          const line =
            new Date().toLocaleTimeString() + "  " + label + "  " + source + "  " +
            lat.toFixed(5) + ", " + lon.toFixed(5);

          setLines((prev) => [line, ...prev].slice(0, 10));
        }
      );
    })();

    return () => {
      sub?.remove();
    };
  }, []);

  return (
    <View style={{ padding: 10, borderWidth: 1, marginBottom: 10 }}>
      <Text style={{ fontWeight: "bold" }}>Location changes</Text>
      {lines.map((l, i) => (
        <Text key={i}>{l}</Text>
      ))}
    </View>
  );
}