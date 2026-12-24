import { parse } from 'protobufjs';

/**
 * The parts of GTFS-Realtime we read and write, with the numbers from
 * https://gtfs.org/documentation/realtime/proto/. Its enums are plain numbers
 * here, so a value added later doesn't break reading.
 */
const PROTO = `
syntax = "proto2";
message FeedMessage {
  required FeedHeader header = 1;
  repeated FeedEntity entity = 2;
}
message FeedHeader {
  required string gtfs_realtime_version = 1;
  optional int32 incrementality = 2;
  optional uint64 timestamp = 3;
}
message FeedEntity {
  required string id = 1;
  optional bool is_deleted = 2;
  optional TripUpdate trip_update = 3;
  optional VehiclePosition vehicle = 4;
  optional Alert alert = 5;
}
message TripDescriptor {
  optional string trip_id = 1;
  optional string start_date = 3;
  optional int32 schedule_relationship = 4;
  optional string route_id = 5;
}
message TripUpdate {
  required TripDescriptor trip = 1;
  repeated StopTimeUpdate stop_time_update = 2;
  optional uint64 timestamp = 4;
}
message StopTimeUpdate {
  optional StopTimeEvent arrival = 2;
  optional StopTimeEvent departure = 3;
  optional string stop_id = 4;
  optional int32 schedule_relationship = 5;
}
message StopTimeEvent {
  optional int64 time = 2;
}
message VehiclePosition {
  optional TripDescriptor trip = 1;
  optional Position position = 2;
  optional uint64 timestamp = 5;
  optional VehicleDescriptor vehicle = 8;
}
message VehicleDescriptor {
  optional string id = 1;
}
message Position {
  required float latitude = 1;
  required float longitude = 2;
}
message Alert {
  repeated TimeRange active_period = 1;
  repeated EntitySelector informed_entity = 5;
  optional int32 effect = 7;
  optional TranslatedString url = 8;
  optional TranslatedString header_text = 10;
  optional TranslatedString description_text = 11;
}
message TimeRange {
  optional uint64 start = 1;
  optional uint64 end = 2;
}
message EntitySelector {
  optional string route_id = 2;
  optional TripDescriptor trip = 4;
  optional string stop_id = 5;
}
message TranslatedString {
  repeated Translation translation = 1;
}
message Translation {
  required string text = 1;
  optional string language = 2;
}`;

export interface GtfsTrip {
  tripId?: string;
  /** The service day, `YYYYMMDD`. */
  startDate?: string;
  scheduleRelationship?: number;
  routeId?: string;
}

export interface GtfsText {
  translation?: { text: string; language?: string }[];
}

export interface GtfsStopTime {
  arrival?: { time?: number };
  departure?: { time?: number };
  stopId?: string;
  scheduleRelationship?: number;
}

export interface GtfsAlert {
  activePeriod?: { start?: number; end?: number }[];
  informedEntity?: { routeId?: string; trip?: GtfsTrip; stopId?: string }[];
  effect?: number;
  url?: GtfsText;
  headerText?: GtfsText;
  descriptionText?: GtfsText;
}

export interface GtfsEntity {
  id: string;
  isDeleted?: boolean;
  tripUpdate?: { trip: GtfsTrip; stopTimeUpdate?: GtfsStopTime[]; timestamp?: number };
  vehicle?: {
    trip?: GtfsTrip;
    position?: { latitude: number; longitude: number };
    timestamp?: number;
    vehicle?: { id?: string };
  };
  alert?: GtfsAlert;
}

export interface GtfsFeed {
  header: { gtfsRealtimeVersion: string; incrementality?: number; timestamp?: number };
  entity?: GtfsEntity[];
}

/** GTFS-Realtime's own numbers. */
export const FULL_DATASET = 0;
export const TRIP_CANCELED = 3;
export const STOP_SKIPPED = 1;
export const STOP_NO_DATA = 2;

const FeedMessage = parse(PROTO).root.lookupType('FeedMessage');

/** Reads a feed. Throws when the bytes aren't one. */
export function decodeFeed(bytes: Uint8Array): GtfsFeed {
  return FeedMessage.toObject(FeedMessage.decode(bytes), { longs: Number }) as GtfsFeed;
}

export function encodeFeed(feed: GtfsFeed): Uint8Array {
  return FeedMessage.encode(FeedMessage.fromObject(feed)).finish();
}
