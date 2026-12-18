/** Things the cheating checks report while the interview runs. The names must match SessionEvent in jobiri-backend. */
export type InterviewEvent =
  | 'left-window' | 'no-face' | 'many-faces' | 'camera-off' | 'virtual-camera' | 'phone-visible' | 'looking-away' | 'many-glances'
  | 'second-screen' | 'copied-text' | 'screen-share-stopped' | 'face-check-on' | 'attention-check-on' | 'screen-check-on';
