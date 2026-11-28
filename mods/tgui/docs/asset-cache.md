# Asset cache system

## Framework for managing browser assets (javascript,css,images,etc)

This manages getting the asset to the client without doing unneeded re-sends, as well as utilizing any configured cdns.

The asset framework is based on /tg/station commit [`827d365`](https://github.com/tgstation/tgstation/tree/827d36532f3239fff064c1d46c791c17da0c2eab/code/modules/asset_cache).
Use the source tag [tgstation/rust-g 7.0.0](https://github.com/tgstation/rust-g/tree/7ba42e2cb84c0fe28862b830d95fa095933f86f4) for IconForge. The binaries attached to the upstream release report version 6.2.0.
CI builds the tag for `i686-unknown-linux-gnu` with Rust 1.98.1. The repository includes a Windows DLL built from the same tag with `cargo build --target i686-pc-windows-msvc --locked --release`.
For a manual Linux deployment, build the same tag with `cargo build --target i686-unknown-linux-gnu --locked --release` and install the resulting `librust_g.so` in the server's library location.

`load_asset_datum()` registers an asset. `get_asset_datum()` also ensures its files are ready.
Use `/datum/asset/spritesheet_batched` and `uni_icon()` for new IconForge sheets. Both sheet types can generate in the background.

The optional settings below go in `config/config.txt`. Use `1` to enable and `0` to disable.

- `CACHE_ASSETS` enables the legacy cross-round cache and defaults to `0`. Clear `cache/assets/` when deploying a new build if this is enabled.
- `SMART_CACHE_ASSETS` enables the IconForge cache in `data/spritesheets/smart_cache/` and defaults to `1`. Entries are validated against their inputs and generator versions.
- `SAVE_SPRITESHEETS` writes generated files to the round log directory and defaults to `0`.

New webroot assets use /tg/'s hash-prefix directories. The server retains the files it previously published at the old URLs.

### SierraBay integration

- The asset loaders use SierraBay's Master Controller, configuration fields, callbacks, and logging. Asset subtype discovery retains the existing `_abstract` marker.
- Connection resources, changelog, NanoUI, and Goonchat retain their existing adapters and filenames. /tg/'s changelog archive and greyscale subsystem are tied to /tg/ content.
- Webroot retains SierraBay's path checks and file verification. Spritesheet CSS loaded from cache uses URLs for the active transport.
- Batched sheets give one caller ownership of each IconForge job so a client request and the background queue can wait for the same generation.

There are two frameworks for using this system:

### Asset datum:

Make a datum in asset_list_items.dm with your browser assets for your thing.

Checkout asset_list.dm for the helper subclasses

The `simple` subclass will most likely be of use for most cases.

Call get_asset_datum() with the type of the datum you created to get your asset cache datum

Call .send(client|usr) on that datum to send the asset to the client. Depending on the asset transport this may or may not block.

Call .get_url_mappings() to get an associated list with the urls your assets can be found at.

### Manual backend:

See the documentation for `/datum/asset_transport` for the backend api the asset datums utilize.

The global variable `SSassets.transport` contains the currently configured transport.

### Notes:

Because byond browse() calls use non-blocking queues, if your code uses output() (which bypasses all of these queues) to invoke javascript functions you will need to first have the javascript announce to the server it has loaded before trying to invoke js functions.

To make your code work with any CDNs configured by the server, you must make sure assets are referenced from the url returned by `get_url_mappings()` or by asset_transport's `get_asset_url()`. (TGUI also has helpers for this.) If this can not be easily done, you can bypass the cdn using legacy assets, see the simple asset datum for details.

CSS files that use url() can be made to use the CDN without needing to rewrite all url() calls in code by using the namespaced helper datum. See the documentation for `/datum/asset/simple/namespaced` for details.
