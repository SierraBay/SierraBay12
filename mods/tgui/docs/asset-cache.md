# Asset cache system

## Framework for managing browser assets (javascript,css,images,etc)

This manages getting the asset to the client without doing unneeded re-sends, as well as utilizing any configured cdns.

The asset framework is based on /tg/station commit [`827d365`](https://github.com/tgstation/tgstation/tree/827d36532f3239fff064c1d46c791c17da0c2eab/code/modules/asset_cache).
Use the source tag [tgstation/rust-g 7.0.0](https://github.com/tgstation/rust-g/tree/7ba42e2cb84c0fe28862b830d95fa095933f86f4) for IconForge. The binaries attached to the upstream release report version 6.2.0.
CI builds the tag for `i686-unknown-linux-gnu` with Rust 1.98.1. The repository includes a Windows DLL built from the same tag with `cargo build --target i686-pc-windows-msvc --locked --release`.
For a manual Linux deployment, build the same tag with `cargo build --target i686-unknown-linux-gnu --locked --release` and install the resulting `librust_g.so` in the server's library location.

`load_asset_datum()` registers an asset. `get_asset_datum()` also ensures its files are ready.
Use `/datum/asset/spritesheet_batched` and `uni_icon()` for new IconForge sheets. Both sheet types can generate in the background.
Assets with `early = TRUE` (such as `/datum/asset/json/icon_ref_map`) are initialized by `SSearly_assets` (`SS_INIT_EARLY_ASSETS`) before `SSassets` (`SS_INIT_ASSETS = SS_INIT_DEFAULT`).

The optional settings below go in `config/config.txt`. Use `1` to enable and `0` to disable unless otherwise noted.

- `ASSET_TRANSPORT` sets the asset transport: `simple` (default, `browse_rsc`) or `webroot` (external HTTP/CDN).
- `ASSET_CDN_WEBROOT` sets the filesystem output directory for `webroot` transport (defaults to `data/asset-store/`).
- `ASSET_CDN_URL` sets the public HTTP(S) base URL for `webroot` assets. For local development, run `python3 tools/localhost-asset-webroot-server.py` from `tools/` (`http://localhost:58715/`).
- `ASSET_SIMPLE_PRELOAD` preloads common/frontend simple assets on client join and defaults to `0`.
- `CACHE_ASSETS` enables the legacy cross-round cache in `cache/assets/` and defaults to `0`. Clear `cache/assets/` when deploying a new build if enabled.
- `SMART_CACHE_ASSETS` enables the IconForge cache in `data/spritesheets/smart_cache/` and defaults to `1`. Entries are validated against their inputs and generator versions.
- `SAVE_SPRITESHEETS` writes generated files to the round log directory and defaults to `0`.

### Icon helpers & TGUI integration

- `icon_metadata()`, `icon_states_fast()`, `icon_exists()`, `icon_exists_or_scream()`, `get_icon_dimensions()`, and `get_icon_dimensions_pure()` use `rust_g` DMI metadata caching where possible while safely falling back for runtime `/icon` objects.
- `md5asfile()`, `generate_and_hash_rsc_file()`, `is_valid_dmi_file()`, `get_icon_dmi_path()`, and `sanitize_css_class_name()` provide RSC-bug-safe hashing, compiled DMI lookup, and sanitized CSS class names.
- `/datum/asset/json/icon_ref_map` indexes compiled `.dmi` paths to `[0xc...]` RSC references and is sent automatically by `/datum/tgui/proc/send_assets()`.
- TGUI v4 loads `icon_ref_map.json` via `handleLoadAssets` (`common/assets` + `common/http` `fetchRetry`) into `Byond.iconRefMap`, and exposes `<Image>` and `<DmIcon>` components adapted for Inferno.

New webroot assets use /tg/'s hash-prefix directories. The server retains the files it previously published at the old URLs.

### SierraBay integration

- The asset loaders use SierraBay's Master Controller (`init_order`), configuration fields, callbacks, and logging. Asset subtype discovery checks both `_abstract` and `is_abstract()`.
- Connection resources (`asset_cache_client.dm`), chunked asset manifest recovery, client preload throttling, NanoUI, and core Goonchat (`icon2html`) retain their existing SierraBay implementations. /tg/'s changelog archive and greyscale subsystem (`GAGS`) are omitted because they depend on /tg/ content.
- Webroot retains SierraBay's path checks and file verification. Spritesheet CSS loaded from cache uses URLs for the active transport.
- Batched sheets keep SierraBay's `generation_in_progress` lock, CSS regeneration on cache load, and scaled/cropped `get_icon_dimensions()` support.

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
