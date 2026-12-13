// src/services/syncService.ts

import NetInfo from "@react-native-community/netinfo";
import NetworkModule from "../specs/NativeNetwork";
import {
  collection,
  addDoc,
  deleteDoc,
  getDocs,
  doc
} from "firebase/firestore";

import {
  firestore
} from "../firebase";

import {
  getUnsyncedEvents,
  markEventSynced
} from "../database";

import {
  NativeEventEmitter
} from "react-native";

export function startSyncListener() {


  console.log(
    "Sync listener started"
  );


  // Try syncing immediately when app starts
  //syncEvents();



  NetInfo.addEventListener(

    async (state) => {


      console.log(
        "Network state:",
        state.isConnected
      );


      if (state.isConnected) {


        await syncEvents();


      }


    }

  );


}




export async function deleteAllEventsUpdate() {

  const snapshot = await getDocs(
    collection(firestore, "events")
  );

  for (const document of snapshot.docs) {

    await deleteDoc(
      doc(firestore, "events", document.id)
    );

  }

}


let isSyncing = false;

export async function syncEvents() {
  if (isSyncing) {
    console.log("Sync already in progress, skipping.");
    return;
  }
  isSyncing = true;

  try {
    console.log("SYNC STARTED");
    const events = getUnsyncedEvents();
    console.log("UNSYNCED EVENTS:", events);

    for (const event of events) {
      console.log("TRYING UPLOAD:", event);
      try {
        const docRef = await addDoc(collection(firestore, "events"), {
          event: event.event,
          location: event.location,
          latitude: event.latitude,
          longitude: event.longitude,
          timestamp: event.timestamp,
        });
        console.log("UPLOADED:", docRef.id);
        markEventSynced(event.id);
      } catch (error) {
        console.log("UPLOAD ERROR:", error);
      }
    }
  } finally {
    isSyncing = false;
  }
}
