# Document One-Shot Promises Polyfill

This polyfills the proposed HTML `document.parsed`, `document.contentLoaded`
and `document.loaded` promises.

Each property is a promise that resolves once the document reaches that point in
its lifecycle:

* `document.parsed`: the parser has finished (`readyState` is no longer `"loading"`).
* `document.contentLoaded`: `DOMContentLoaded` has fired.
* `document.loaded`: the window `load` event has fired.

## Installation

### With npm

If you're using npm, import the package:

```js
import "document-one-shot-promises-polyfill";
```

This will automatically apply the polyfill if required.

If you'd like to manually apply the polyfill, you can instead import the
`isSupported` and `apply` functions directly from the `./document-promises.js`
file, which is mapped to `/fn`:

```js
import { isSupported, apply } from "document-one-shot-promises-polyfill/fn";
if (!isSupported()) apply();
```

An `isPolyfilled` function is also available, to detect if the promises come
from this polyfill rather than the browser:

```js
import { isPolyfilled } from "document-one-shot-promises-polyfill/fn";
console.log(isPolyfilled());
```

Alternatively, if you're not using a package manager, you can use the `unpkg` script:

```html
<!-- polyfill automatically -->
<script
  type="module"
  async
  src="https://unpkg.com/document-one-shot-promises-polyfill@latest/document-promises.min.js"
></script>
```

```html
<!-- polyfill manually -->
<script type="module" async>
  import {isSupported, apply} from "https://unpkg.com/document-one-shot-promises-polyfill@latest/document-promises.js"
  if (!isSupported()) apply();
</script>
```

## Usage

```js
await document.contentLoaded;
document.querySelector("main").classList.add("ready");
```

## Limitations

The promises are not reset when `document.open()` returns a document to the
`"loading"` state.

The polyfill only patches the window it runs in. To use the promises of an
iframe's document, load the polyfill inside the iframe too.

Without usable navigation timing (for example when it is disabled, or rounded to
zero by fingerprinting resistance), a polyfill applied after the document has
finished parsing can't tell whether `DOMContentLoaded` or `load` have already
fired. In these cases `contentLoaded` resolves when `readyState` becomes
`"complete"`, or if the polyfill was applied once `readyState` was already
`"complete"`, then `loaded` resolves immediately. These means it's possible for
the promise to resolve before `load` fires. The same applies to the documents of
other windows.

If a `load` listener on `window` that runs before the polyfill's own listener
calls `stopImmediatePropagation()`, `loaded` never resolves. Likewise, stopping
propagation of `readystatechange` before it reaches the document (for example in
a capturing listener on `window`) leaves `parsed` pending.
