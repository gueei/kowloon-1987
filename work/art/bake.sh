#!/bin/sh
set -eu
clang++ -O3 -std=c++17 -o art/bake art/bake.cpp
art/bake
node -e "const fs=require('fs'); fs.writeFileSync('assets/volume.bin',require('zlib').deflateSync(fs.readFileSync('art/light.raw'),{level:9}));"
du -h assets/volume.bin
