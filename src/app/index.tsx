

import * as Location from "expo-location";
import Mapbox from "@rnmapbox/maps";
import Storage from "expo-sqlite/kv-store";
import { LOCATION_TASK, bg, REGION } from "../tasks/geofenceTask";



import { initializeDatabase, getAllEvents, deleteAllEvents } from "../database";

import AddressSearch from "../components/AddressSearch";

import { View, Text, Button, FlatList, Alert, TextInput } from "react-native";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "expo-router";

import * as Notifications from "expo-notifications";


const MAPBOX_TOKEN = "pk.eyJ1Ijoib3NjYWlwYXVsIiwiYSI6ImNtdmJxazlicDAwOXoyeHBtYWkwdzJqOGgifQ.0AaV8n3KWhAzHpBi9rvxqQ";
Mapbox.setAccessToken(MAPBOX_TOKEN);

function circlePolygon(lat: number, lon: number, radiusM: number, points = 64) {
  const coords: [number, number][] = [];
  const dLat = radiusM / 111320;
  const dLon = radiusM / (111320 * Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= points; i++) {
    const a = (i / points) * 2 * Math.PI;
    coords.push([lon + dLon * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  return {
    type: "Feature" as const,
    properties: {},
    geometry: { type: "Polygon" as const, coordinates: [coords] },
  };
}

export default function Index() {
  const [, tick] = useState(0);
  const [saved, setSaved] = useState("none");
  const [fence, setFence] = useState<any>(null); // null until Create Geofence is pressed
const [picked, setPicked] = useState<any>(null); // address chosen in the search box
const [events, setEvents] = useState<any[]>([]);

const [follow, setFollow] = useState(true); // true = camera follows the red dot

const router = useRouter();
const lastSeenId = useRef(0);


const [radiusText, setRadiusText] = useState(""); // radius in meters, typed by the user

  // Refresh the screen every second so Runs and the red dot update
useEffect(() => {
  initializeDatabase();

  lastSeenId.current = (getAllEvents() as any[]).reduce((m, e) => Math.max(m, e.id), 0);

  try {
    const raw = Storage.getItemSync("geofence");
    if (raw) setFence(JSON.parse(raw));
  } catch (e) {}

  const t = setInterval(() => {
    tick((n) => n + 1);
    setEvents(getAllEvents() as any[]);
    try {
      setSaved(Storage.getItemSync("lastPos") ?? "none");
    } catch (e) {
      setSaved("none");
    }
  }, 1000);
  return () => clearInterval(t);
}, []);

const lastResponse = Notifications.useLastNotificationResponse();
useEffect(() => {
  const url = lastResponse?.notification.request.content.data?.url;
  if (typeof url === "string") router.push(url as any);
}, [lastResponse]);

useEffect(() => {
  for (const e of events) {
    if (e.id > lastSeenId.current) {
      lastSeenId.current = e.id;
      if (e.event === "ENTER") router.push("/welcome");
    }
  }
}, [events]);


  async function start() {
     console.log("START pressed");
    try {
      await Location.requestForegroundPermissionsAsync();
      await Location.requestBackgroundPermissionsAsync();
      await Notifications.requestPermissionsAsync();

      if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
        await Location.stopLocationUpdatesAsync(LOCATION_TASK);
      }
      await Location.startLocationUpdatesAsync(LOCATION_TASK, {
        accuracy: Location.Accuracy.High,
        timeInterval: 3000,
        distanceInterval: 0,
        foregroundService: {
          notificationTitle: "Tracking",
          notificationBody: "Watching location",
          killServiceOnDestroy: false,
        },
      });
      console.log("START ok");
    } catch (e) {
      console.log("START error", String(e));
    }
  }

function createGeofence() {
  // picked address if there is one, otherwise the red dot's position
  const spot = picked ?? (pos ? { label: "My location", ...pos } : null);

  if (!spot) {
    Alert.alert("No location yet", "Press Start and wait for the red dot to appear.");
    return;
  }

  const r = Number(radiusText);
  if (!(r > 0)) {
    Alert.alert("Enter a radius", "Type a radius in meters, like 10.");
    return;
  }

  const region = {
    name: spot.label,
    latitude: spot.latitude,
    longitude: spot.longitude,
    radius: r,
  };

  deleteAllEvents(); // so the first ENTER or EXIT makes a card
  lastSeenId.current = 0; // only needed if you added the welcome-page effect
  try { Storage.setItemSync("geofence", JSON.stringify(region)); } catch (e) {}
  setFence(region);
}


  // Red dot position comes from the last location the task saved
  let pos: { latitude: number; longitude: number } | null = null;
  try {
    const p = saved !== "none" ? JSON.parse(saved) : null;
    if (p && typeof p.latitude === "number" && typeof p.longitude === "number") pos = p;
  } catch (e) {}

const center: [number, number] = follow
  ? pos
    ? [pos.longitude, pos.latitude]
    : [REGION.longitude, REGION.latitude]
  : picked
  ? [picked.longitude, picked.latitude]
  : [REGION.longitude, REGION.latitude];

  const fenceShape = fence
    ? circlePolygon(fence.latitude, fence.longitude, fence.radius)
    : null;

  return (
    <View style={{ flex: 1, padding: 20, paddingTop: 70 }}>
      <Text style={{ fontSize: 20 }}>Runs: {bg.runs}</Text>

      <View style={{ height: 320, marginVertical: 10, borderRadius: 12, overflow: "hidden" }}>
        <Mapbox.MapView style={{ flex: 1 }}>
          <Mapbox.Camera
            centerCoordinate={center}
            zoomLevel={17}
            animationMode="flyTo"
            animationDuration={800}
          />

          {fenceShape && (
            <Mapbox.ShapeSource id="homeFence" shape={fenceShape}>
              <Mapbox.FillLayer id="homeFenceFill" style={{ fillColor: "rgba(0,120,255,0.25)" }} />
              <Mapbox.LineLayer id="homeFenceLine" style={{ lineColor: "#0078ff", lineWidth: 2 }} />
            </Mapbox.ShapeSource>
          )}

          {pos && (
            <Mapbox.PointAnnotation
              key={`${pos.latitude},${pos.longitude}`}
              id="me"
              coordinate={[pos.longitude, pos.latitude]}
            >
              <View
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 9,
                  backgroundColor: "red",
                  borderWidth: 2,
                  borderColor: "white",
                }}
              />
            </Mapbox.PointAnnotation>
          )}
        </Mapbox.MapView>
      </View>
<AddressSearch
  token={MAPBOX_TOKEN}
  onPick={(p) => {
    setPicked(p);
    setFollow(false);
  }}
/>
<Text>Picked: {picked ? picked.label : "none"}</Text>
<TextInput
  value={radiusText}
  onChangeText={setRadiusText}
  placeholder="Radius in meters"
  keyboardType="numeric"
  style={{ borderWidth: 1, borderRadius: 8, padding: 10, marginVertical: 6 }}
/>
<Button
  title="Delete All"
  onPress={() => {
    deleteAllEvents();
    lastSeenId.current = 0;
    setEvents([]);
  }}
/>

      <Button title="Start" onPress={start} />
      <Button title="Create Geofence" onPress={createGeofence} />
<Button title={follow ? "Follow: On" : "Follow: Off"} onPress={() => setFollow(!follow)} />
<FlatList
  data={events}
  keyExtractor={(e) => e.id.toString()}
  renderItem={({ item }) => (
    <View style={{ borderWidth: 1, borderRadius: 8, padding: 12, marginTop: 10 }}>
      <Text style={{ fontWeight: "bold" }}>{item.event} {item.location}</Text>
      <Text>{item.latitude}, {item.longitude}</Text>
      <Text>{item.timestamp}</Text>
    </View>
  )}
/>

    </View>
  );
}