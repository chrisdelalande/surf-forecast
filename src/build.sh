#!/bin/sh
# Génère ../index.html à partir des sources. Le détail est dans build.py.
set -e
python3 "$(dirname "$0")/build.py"
