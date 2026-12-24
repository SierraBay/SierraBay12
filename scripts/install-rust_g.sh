#!/usr/bin/env bash
set -euo pipefail

if [ -f ~/.byond/bin/librust_g.so ]; then
  echo "Using cached ~/.byond/bin/librust_g.so."
else
  echo "Building rust-g ${RUST_G_VERSION} from its source tag."
  build_dir=$(mktemp -d)
  trap 'rm -rf -- "$build_dir"' EXIT
  git clone --depth 1 --branch "$RUST_G_VERSION" "https://github.com/${RUST_G_REPO}.git" "$build_dir"
  rustup toolchain install "$RUST_G_TOOLCHAIN" --profile minimal --target i686-unknown-linux-gnu
  (
    cd "$build_dir"
    CARGO_NET_GIT_FETCH_WITH_CLI=true cargo "+$RUST_G_TOOLCHAIN" build --target i686-unknown-linux-gnu --locked --release
  )
  mkdir -p ~/.byond/bin
  install -m 755 "$build_dir/target/i686-unknown-linux-gnu/release/librust_g.so" ~/.byond/bin/librust_g.so
fi

chmod +x ~/.byond/bin/librust_g.so

echo "LDD ~/.byond/bin/librust_g.so:"
ldd ~/.byond/bin/librust_g.so
