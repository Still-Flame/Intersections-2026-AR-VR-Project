"""Prints the door list for js/locations.js: one door per brown door on the back wall of each arcade corridor
in Lakshmi's courtyard (courtyard.js builds four arcades; every other bay has a door)."""
import math, json
doors = []
for ln, mx, mz, ry in [(36, 0, -22, 0), (36, 0, 22, math.pi), (44, 18, 0, -math.pi / 2), (44, -18, 0, math.pi / 2)]:
    n = round(ln / 4.6); bw = ln / n
    for i in range(0, n, 2):
        x = -ln / 2 + bw * (i + .5)
        w = lambda lx, lz: (round(lx * math.cos(ry) + lz * math.sin(ry) + mx, 2), round(-lx * math.sin(ry) + lz * math.cos(ry) + mz, 2))
        doors.append({"at": w(x, -3.9), "returnAt": w(x, -2.0), "yaw": round(math.degrees(ry + math.pi) % 360, 1)})
print(json.dumps(doors, indent=1))
