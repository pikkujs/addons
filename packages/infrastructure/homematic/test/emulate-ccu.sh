#!/bin/sh
# A Homematic CCU without the hardware: OpenCCU, the software a CCU3 runs, in a container with no special access.
# It has no radio, so its classic service gets a gateway that does not exist. That is enough for its 50 virtual buttons
# (BidCoS-RF:1 to :50): setting PRESS_SHORT on one makes the CCU report a real key press. Homematic IP needs a radio module.
#   sh emulate-ccu.sh        start it; user Admin, no password
#   sh emulate-ccu.sh stop   remove it
set -e
name=pikku-emulated-ccu
if [ "$1" = stop ]; then docker rm -f "$name"; exit; fi
docker run -d --name "$name" --memory 2g --cpus 2 -p 127.0.0.1:8080:80 -p 127.0.0.1:2001:2001 -p 127.0.0.1:9292:9292 \
  --add-host host.docker.internal:host-gateway ghcr.io/openccu/openccu:latest >/dev/null
echo 'Starting, about a minute'
tries=0
until docker logs "$name" 2>&1 | grep -q 'Finished Boot'; do
  tries=$((tries + 1)); [ "$tries" -lt 60 ] || { echo 'It did not start'; exit 1; }
  sleep 3
done
docker exec "$name" sh -c '
  grep -v "^#" /etc/config/rfd.conf > /var/etc/rfd.conf
  printf "\n[Interface 0]\nType = Lan Interface\nSerial Number = NEQ0000001\nIP Address = 127.0.0.1\nEncryption Key = \n" >> /var/etc/rfd.conf
  printf "BidCoS-Address = 0xFE1234\nSerialNumber = NEQ0000001\n" > /etc/config/ids
  mkdir -p /etc/config/rfd
  start-stop-daemon -S -q -b -m -p /var/run/rfd.pid --exec /bin/rfd -- -f /var/etc/rfd.conf -l 1
  sleep 4; pidof rfd >/dev/null'
echo 'Ready: HOMEMATIC={"host":"127.0.0.1","interfaces":["BidCos-RF","VirtualDevices"],"callbackHost":"host.docker.internal","ports":{"web":8080}}'
