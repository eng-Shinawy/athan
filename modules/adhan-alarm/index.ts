import { requireNativeModule } from 'expo';

export type Alarm = { time: number; name: string };

export default requireNativeModule<{
  schedule(alarmsJson: string): Promise<void>;
  setSound(uri: string): Promise<void>;
  play(name: string): Promise<void>;
  stop(): Promise<void>;
}>('AdhanAlarm');
