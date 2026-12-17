/** Input and expected are written as JSON. Separate two inputs with a comma. */
export interface CodingTestCase {
  id: string;
  input: string;
  expected: string;
  /** Candidates see that a hidden test exists, but not its values. */
  hidden: boolean;
}
