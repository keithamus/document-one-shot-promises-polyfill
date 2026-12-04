export {};

declare global {
  interface Document {
    readonly parsed: Promise<undefined>;
    readonly contentLoaded: Promise<undefined>;
    readonly loaded: Promise<undefined>;
  }
}
