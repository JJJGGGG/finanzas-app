# Testing on the phone

How to connect the Android test phone (Motorola moto g34 5G) to the computer with `adb`, so that
`npm run android`, the Metro logs and `npm run eval:whisper:add` work.

Both connection methods need **Developer options** turned on (Settings → About phone → tap
**Build number** 7 times).

## Wireless (recommended)

Needs Android 11+, with the phone and the computer on the same Wi-Fi network.

### Pair (once per computer)

1. Settings → System → Developer options → tap the words **Wireless debugging** (not just the
   switch), turn it on and allow the network.
2. Tap **Pair device with pairing code** and **keep the popup open** (closing it makes the code
   stop working). It shows a 6-digit code and a **pairing** address, such as `192.168.1.81:42623`.
3. On the computer:
   ```sh
   adb pair <ip>:<pairing-port> <code>
   ```
   Expected: `Successfully paired to …`.

### Connect (every session)

1. On the main Wireless debugging screen, read **IP address & Port**, such as
   `192.168.1.81:40347`. This **connect** port is different from the pairing port.
2. On the computer:
   ```sh
   adb connect <ip>:<connect-port>
   adb devices -l    # should list the phone as "device"
   ```

The connect port changes every time Wireless debugging is turned on again (after a reboot or a
Wi-Fi change), so check the screen again and rerun `adb connect`. You don't need to pair again.

### Troubleshooting

- `failed to connect`: the phone isn't paired yet, or you used the pairing port. Pair first, then
  connect with the port from the main screen.
- `error: protocol fault (couldn't read status message)` while pairing: wrong port (you used the
  connect port) or the code expired. Open the popup again and use its address and code.
- To find which network the computer is on: `ip -4 -o addr show`. The phone must be on the same one
  (for example `192.168.1.x`).

## USB

1. Use a cable that **carries data** (many USB-C cables only charge), plugged straight into the
   computer.
2. Unlock the phone, plug it in, and in the USB notification choose **File transfer**.
3. Developer options → **USB debugging** on. Accept the **Allow USB debugging?** prompt.

If no prompt appears:

- `lsusb | grep -i motorola` shows nothing: the computer doesn't see the phone. Change the cable
  or the port. This isn't an adb problem.
- The phone shows up in `lsusb` but not in `adb devices`: Developer options → **Revoke USB
  debugging authorizations**, then plug it back in. Or restart adb: `adb kill-server && adb devices`.

## Then

- `npm run android` builds and installs the debug build. `adb run-as`, used by the Whisper
  benchmark, only works on debug builds.
- Device-only measurements (speed, RAM) are taken by hand. See `docs/benchmarks/whisper-benchmark.md`.
