import * as TaskManager from "expo-task-manager";
import Storage from "expo-sqlite/kv-store";

import { initializeDatabase, saveEvent, getLastEvent } from "../database";
import * as Notifications from "expo-notifications";

export const LOCATION_TASK = "location-poll-task";

export const bg = { runs: 0 };

export const REGION = { name: "Home", latitude: 41.9067262, longitude: -88.0055248, radius: 10 };



function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

TaskManager.defineTask(LOCATION_TASK, async ({ data, error }: any) => {
  bg.runs += 1;
  console.log("TASK run #" + bg.runs);

  if (error) {
    console.log("TASK error", String(error.message ?? error));
    return;
  }

  try {
    initializeDatabase();
    for (const loc of data?.locations ?? []) {
      const { latitude, longitude } = loc.coords;
      Storage.setItemSync("lastPos", JSON.stringify({ latitude, longitude }));

      const raw = Storage.getItemSync("geofence");
      if (!raw) continue;
      const region = JSON.parse(raw);

      const inside =
        distanceMeters(latitude, longitude, region.latitude, region.longitude) <= region.radius;
      const label = inside ? "ENTER" : "EXIT";

      if (getLastEvent(region.name)?.event === label) continue;

      saveEvent(label, region.name, latitude, longitude);

if (label === "ENTER") {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Geofence Entered",
      body: `You entered ${region.name}`,
      sound: true,
      data: { url: "/welcome" },
    },
    trigger: null,
  });
}

    }
  } catch (e) {
    console.log("TASK error", String(e));
  }
});