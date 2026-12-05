#!/usr/bin/env bash
set -euo pipefail

sudo dpkg --add-architecture i386
sudo apt update || true
sudo apt install -y libgcc-s1:i386 g++-multilib zlib1g-dev:i386 libcurl4:i386
