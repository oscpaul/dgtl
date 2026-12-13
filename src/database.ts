// src/database.js

import * as SQLite from "expo-sqlite";
import * as Crypto from "expo-crypto";
// Open (or create) the local database.
//const db = SQLite.openDatabaseSync("geofence.db");
const db = SQLite.openDatabaseSync("geofence.db", { useNewConnection: true });
/**
 * Create the events table if it doesn't already exist.
 */
export function deleteAllEvents() {

  db.runSync(`
    DELETE FROM events
  `);

  console.log("All events deleted");

}

export function getLastEvent(location: string) {
  return db.getFirstSync(
    `SELECT * FROM events WHERE location = ? ORDER BY id DESC LIMIT 1`,
    [location]
  ) as { event: string } | null;
}

export function initializeDatabase() {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event TEXT NOT NULL,
      location TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      timestamp TEXT NOT NULL,
      synced INTEGER NOT NULL DEFAULT 0
    );
  `);

  console.log("Database initialized.");
}

/**
 * Save a new event locally.
 */
export function saveEvent(
  event: string,
  location: string,
  latitude: number,
  longitude: number
) {


  db.runSync(
    `
    INSERT INTO events
    (
      event,
      location,
      latitude,
      longitude,
      timestamp,
      synced
    )

    VALUES
    (
      ?,
      ?,
      ?,
      ?,
      ?,
      ?
    )
    `,
    [
      event,
      location,
      latitude,
      longitude,
      new Date().toLocaleString("en-US", { timeZone: "America/Chicago" }),
      0
    ]
  );


}



/**
 * Return every event.
 */
export function getAllEvents() {
  const fresh = SQLite.openDatabaseSync("geofence.db", { useNewConnection: true });
  try {
    return fresh.getAllSync(`SELECT * FROM events ORDER BY id DESC`);
  } finally {
    fresh.closeSync();
  }
}
/**
 * Return only events that have NOT
 * been uploaded to Firebase.
 */
export function getUnsyncedEvents() {
  return db.getAllSync(`
      SELECT *
      FROM events
      WHERE synced = 0
      ORDER BY id ASC
  `);
}

/**
 * Mark an event as uploaded.
 */
export function markEventSynced(id: number) {

  db.runSync(
    `
    UPDATE events
    SET synced = 1
    WHERE id = ?
    `,
    [id]
  );

}





export default db;
