#!/usr/bin/env bash
# setup_machine.sh: what the real-time side needs on a building machine (Ubuntu 24.04 with an NVIDIA card): node, Chrome, KTX tools, three, gltf-transform, puppeteer
set -u; export DEBIAN_FRONTEND=noninteractive; mkdir -p /opt/rt && cd /opt/rt
[ -x /opt/node/bin/node ] || { curl -sSfL https://nodejs.org/dist/v24.11.1/node-v24.11.1-linux-x64.tar.xz -o node.tar.xz && mkdir -p /opt/node && tar xJf node.tar.xz -C /opt/node --strip-components=1 && ln -sf /opt/node/bin/{node,npm,npx} /usr/local/bin/; }
[ -x /usr/bin/google-chrome ] || { curl -sSfL https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb -o chrome.deb; while fuser /var/lib/dpkg/lock-frontend >/dev/null 2>&1; do sleep 2; done; apt-get -o DPkg::Lock::Timeout=200 install -y -qq --no-install-recommends ./chrome.deb xvfb fonts-dejavu-core > chrome.log 2>&1; }
[ -x /usr/bin/ktx ] || { curl -sSfL https://github.com/KhronosGroup/KTX-Software/releases/download/v4.4.2/KTX-Software-4.4.2-Linux-x86_64.deb -o ktx.deb && apt-get -o DPkg::Lock::Timeout=200 install -y -qq --no-install-recommends ./ktx.deb > ktx.log 2>&1; }
[ -d node_modules/three ] || npm install --no-audit --no-fund three@0.188.0 @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer puppeteer-core sharp draco3d > npm.log 2>&1
python3 -c "import xatlas" 2>/dev/null || pip install -q --break-system-packages xatlas > pip.log 2>&1
node --version; google-chrome --version; ktx --version; ls node_modules | wc -l; python3 -c "import xatlas; print('xatlas ok')"; echo RT-SET
