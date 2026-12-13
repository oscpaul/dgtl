import React, { useState, useCallback } from "react";
import { View, Text } from "react-native";
import { useFocusEffect } from "expo-router";

export default function Welcome() {
  const [Scene, setScene] = useState<any>(null);
  const [err, setErr] = useState("");

  useFocusEffect(
    useCallback(() => {
      if (Scene || err) return;
      try {
        const Comp = require("../components/CoffeeScene").default;
        setScene(() => Comp);
      } catch (e: any) {
        setErr(String(e?.message ?? e));
      }
    }, [Scene, err])
  );

  if (err) {
    return (
      <View style={{ flex: 1, padding: 30, justifyContent: "center" }}>
        <Text style={{ fontWeight: "bold" }}>3D failed to load:</Text>
        <Text>{err}</Text>
      </View>
    );
  }
  if (!Scene) return <View style={{ flex: 1 }} />;
  return <Scene />;
}