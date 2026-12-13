import React, { useEffect, useState } from "react";
import { View, Text } from "react-native";
import * as Location from "expo-location";

export default function MockCheck() {
  const [perm, setPerm] = useState("checking...");
  const [mockedCount, setMockedCount] = useState(0);
  const [realCount, setRealCount] = useState(0);
  const [lines, setLines] = useState<string[]>([]);

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;

    (async () => {
      const p = await Location.requestForegroundPermissionsAsync();
      setPerm(p.status);
      if (p.status !== "granted") return;

      sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 1000,
          distanceInterval: 0,
        },
        (loc) => {
          const isMock = loc.mocked === true;
          if (isMock) setMockedCount((c) => c + 1);
          else setRealCount((c) => c + 1);

          const line =
            new Date().toLocaleTimeString() +
            "  " +
            (isMock ? "MOCK" : "REAL") +
            "  " +
            loc.coords.latitude.toFixed(5) +
            ", " +
            loc.coords.longitude.toFixed(5);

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
      <Text style={{ fontWeight: "bold" }}>Mock location check</Text>
      <Text>Permission: {perm}</Text>
      <Text>MOCK readings: {mockedCount}</Text>
      <Text>REAL readings: {realCount}</Text>
      {lines.map((l, i) => (
        <Text key={i}>{l}</Text>
      ))}
    </View>
  );
}