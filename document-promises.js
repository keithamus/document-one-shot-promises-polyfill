const names = ["parsed", "contentLoaded", "loaded"];

export function isSupported() {
  return (
    typeof Document !== "undefined" &&
    names.every((name) => name in Document.prototype)
  );
}

export function isPolyfilled() {
  const getter = Object.getOwnPropertyDescriptor(
    globalThis.Document?.prototype || {},
    "parsed",
  )?.get;
  return !!getter && !/native code/i.test(getter.toString());
}

export function apply() {
  const cache = new WeakMap();
  const readyStateGetter = Object.getOwnPropertyDescriptor(
    Document.prototype,
    "readyState",
  ).get;
  const initialState = document.readyState;
  const firedInRealm = new Set();

  const until = (target, type, test) =>
    new Promise((resolve) => {
      const check = (event) => {
        if (test(event)) {
          target.removeEventListener(type, check);
          resolve();
        }
      };
      target.addEventListener(type, check);
    });

  const trusted = (target, type) =>
    until(target, type, (event) => event.isTrusted);

  const recording =
    initialState === "loading" || initialState === "interactive";
  if (recording) {
    const record = (event) => event.isTrusted && firedInRealm.add(event.type);
    addEventListener("DOMContentLoaded", record, true);
    addEventListener("load", record, true);
  }

  const create = (targetDocument) => {
    const readyState = () => readyStateGetter.call(targetDocument);
    const view = targetDocument.defaultView;
    const navigationEntry = view?.performance.getEntriesByType("navigation")[0];
    const hasFired = (type, timingKey) => {
      if (!view) return true;
      if (view === globalThis && recording) {
        if (
          firedInRealm.has(type) ||
          (view.event?.isTrusted && view.event.type === type)
        )
          return true;
        if (type === "load" || initialState === "loading") return false;
      }
      return navigationEntry?.[timingKey] > 0 || readyState() === "complete";
    };

    const parsed =
      readyState() !== "loading" || !view
        ? Promise.resolve()
        : until(
            targetDocument,
            "readystatechange",
            () => readyState() !== "loading",
          );

    const contentLoaded = hasFired(
      "DOMContentLoaded",
      "domContentLoadedEventStart",
    )
      ? Promise.resolve()
      : Promise.race([
          trusted(targetDocument, "DOMContentLoaded"),
          until(
            targetDocument,
            "readystatechange",
            () => readyState() === "complete",
          ),
        ]);

    const loaded = hasFired("load", "loadEventStart")
      ? Promise.resolve()
      : trusted(view, "load");

    return { parsed, contentLoaded, loaded };
  };

  for (const name of names) {
    Object.defineProperty(Document.prototype, name, {
      configurable: true,
      enumerable: true,
      get() {
        let promises = cache.get(this);
        if (!promises) cache.set(this, (promises = create(this)));
        return promises[name];
      },
    });
    Document.prototype[Symbol.unscopables][name] = true;
  }
}
