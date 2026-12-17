export interface CallSettings {
  fromHour: number;
  toHour: number;
  attempts: number;
  retryHours: number;
  voicemail: string;
}
