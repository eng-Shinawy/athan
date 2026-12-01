import { requireNativeModule } from 'expo';

export type Alarm = { time: number; name: string; pre: boolean };

export default requireNativeModule<{
  schedule(alarmsJson: string): Promise<void>;
  setSound(uri: string): Promise<void>;
  play(name: string): Promise<void>;
  stop(): Promise<void>;
  state(): 'idle' | 'playing' | 'muted';
  toggleMute(): Promise<void>;
  setFajrSpecial(on: boolean): Promise<void>;
  announce(name: string): Promise<void>;
}>('AdhanAlarm');
