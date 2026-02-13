export class TrivyScanError extends Error {
  constructor(
    message: string,
    public readonly exitCode?: number,
  ) {
    super(message);
    this.name = "TrivyScanError";
  }
}
