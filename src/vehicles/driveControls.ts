/** What a driver, human or bot, asks of a vehicle on one simulation step. */
export interface DriveControls {
  /** -1 is full reverse, +1 is full forward. */
  readonly throttle: number;
  /** -1 is full left, +1 is full right. */
  readonly steer: number;
  /** Whether the driver is asking for nitro. */
  readonly boost: boolean;
}

export const IDLE_CONTROLS: DriveControls = { throttle: 0, steer: 0, boost: false };
