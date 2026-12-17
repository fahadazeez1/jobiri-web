/** The message that opens the next step. The step stays closed until it is sent. */
export interface StepInvite {
  stepName: string;
  sendAt: string;
}
