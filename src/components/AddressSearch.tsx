import React, { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable } from "react-native";

type Place = { label: string; latitude: number; longitude: number };

export default function AddressSearch({
  token,
  onPick,
}: {
  token: string;
  onPick: (p: Place) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [msg, setMsg] = useState("");
  const skipNext = useRef(false);
  const reqId = useRef(0);

  // search automatically as the person types (after a short pause)
  useEffect(() => {
    if (skipNext.current) {
      skipNext.current = false;
      return;
    }
    const q = query.trim();
    if (q.length < 3) {
      setResults([]);
      setMsg("");
      return;
    }
    const id = ++reqId.current;
    const timer = setTimeout(async () => {
      try {
        const url =
          "https://api.mapbox.com/search/geocode/v6/forward?q=" +
          encodeURIComponent(q) +
          "&autocomplete=true&limit=5&access_token=" +
          token;
        const res = await fetch(url);
        if (id !== reqId.current) return; // a newer search started
        if (!res.ok) {
          setMsg("Search error: HTTP " + res.status);
          return;
        }
        const json = await res.json();
        if (id !== reqId.current) return;
        const places: Place[] = (json.features ?? []).map((f: any) => ({
          label: f.properties?.full_address ?? f.properties?.name ?? "Unknown",
          longitude: f.geometry.coordinates[0],
          latitude: f.geometry.coordinates[1],
        }));
        setResults(places);
        setMsg(places.length ? "" : "No results");
      } catch (e) {
        if (id === reqId.current) setMsg("Search error: " + String(e));
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, token]);

  return (
    <View style={{ marginVertical: 6 }}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Type an address"
        autoCorrect={false}
        style={{ borderWidth: 1, borderRadius: 8, padding: 10 }}
      />
      {msg ? <Text>{msg}</Text> : null}
      {results.map((p, i) => (
        <Pressable
          key={i}
          onPress={() => {
            skipNext.current = true;
            setQuery(p.label);
            setResults([]);
            onPick(p);
          }}
          style={{ padding: 10, borderBottomWidth: 1 }}
        >
          <Text>{p.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}