"""
UNDO MISSION — 3D Crime Investigation House (Pure Python 3D Engine)
Zero external dependencies: runs on standard library tkinter + math.

Controls:
  - W / A / S / D or Arrow Keys : Walk
  - Mouse Drag (or Q / R)       : Look around
  - F / Space                   : Inspect nearest glowing 3D clue
  - Ctrl+Z                      : Undo last clue / undo false accusation
  - 1 / 2 / 3                   : Switch between the 3 Crime Cases
  - On-screen Joystick          : Click & drag bottom-left pad to move
"""

import math
import time
import tkinter as tk
from tkinter import messagebox

WIDTH, HEIGHT = 1040, 660
FOV = 540.0
NEAR = 0.25

CASES = [
    {
        "title": "Case 01: The Vanishing Diamond",
        "suspects": ["The Butler (Muddy Boots)", "The Rival Collector", "The Housekeeper"],
        "culprit": 0,
        "clues": [
            ("Empty Display Case", (0.0, 1.15, -2.5), "#ff2e93", "Glass was cut from INSIDE—no forced entry."),
            ("Muddy Bootprint", (-3.2, 0.25, 1.6), "#ffe600", "Size 11 garden bootprint leading to the patio."),
            ("Torn Receipt", (3.4, 1.05, -1.8), "#00e676", "Pawn shop deposit slip dated yesterday."),
            ("Disabled Keypad", (4.5, 1.4, 0.4), "#38bdf8", "Alarm disabled using the staff master PIN."),
            ("Spare Key Under Rug", (-1.4, 0.25, 2.8), "#fb923c", "Only the butler knew this hiding spot."),
        ],
    },
    {
        "title": "Case 02: The Poisoned Espresso",
        "suspects": ["The Business Partner", "The Chef", "The Neighbor"],
        "culprit": 0,
        "clues": [
            ("Spilled Espresso Mug", (-0.4, 0.85, 0.2), "#ff2e93", "Sleeping drops were stirred in after brewing."),
            ("Empty Vial Behind Sofa", (-3.6, 0.35, -2.2), "#ffe600", "Prescribed to the Business Partner."),
            ("Shredded Contract", (3.3, 1.05, -2.0), "#00e676", "Host planned to dissolve the partnership at 9 AM."),
            ("Stopped Watch (11:42)", (1.8, 0.25, 2.4), "#38bdf8", "Shattered during a brief scuffle."),
            ("Locked Patio Latch", (0.0, 1.3, -4.4), "#fb923c", "Locked from inside—no outsider entered."),
        ],
    },
    {
        "title": "Case 03: The Sabotaged Server",
        "suspects": ["The Disgruntled Intern", "The Freelance Designer", "The Delivery Driver"],
        "culprit": 0,
        "clues": [
            ("Cut Ethernet Cable", (3.6, 0.65, -1.6), "#ff2e93", "Snipped with wire cutters from the desk."),
            ("Sticky Note Password", (3.1, 1.2, -2.2), "#ffe600", "Reads 'admin123' in hurried handwriting."),
            ("Rogue USB Drive", (-2.8, 0.25, 0.5), "#00e676", "Contains an auto-wipe script."),
            ("Half-Eaten Donut", (-0.2, 0.85, 0.3), "#38bdf8", "Strawberry glaze—only the Intern eats these."),
            ("Unlocked Safe", (-4.1, 1.15, -3.4), "#fb923c", "Backup drives were stolen before the wipe."),
        ],
    },
]


def make_box(cx, cy, cz, w, h, d, colors):
    """Create 6 quad faces of an axis-aligned 3D box."""
    hw, hh, hd = w * 0.5, h * 0.5, d * 0.5
    v = [
        (cx - hw, cy - hh, cz - hd),
        (cx + hw, cy - hh, cz - hd),
        (cx + hw, cy + hh, cz - hd),
        (cx - hw, cy + hh, cz - hd),
        (cx - hw, cy - hh, cz + hd),
        (cx + hw, cy - hh, cz + hd),
        (cx + hw, cy + hh, cz + hd),
        (cx - hw, cy + hh, cz + hd),
    ]
    faces = [
        ([v[0], v[1], v[2], v[3]], colors[0]),  # Back
        ([v[5], v[4], v[7], v[6]], colors[1]),  # Front
        ([v[4], v[0], v[3], v[7]], colors[2]),  # Left
        ([v[1], v[5], v[6], v[2]], colors[3]),  # Right
        ([v[3], v[2], v[6], v[7]], colors[4]),  # Top
        ([v[4], v[5], v[1], v[0]], colors[5]),  # Bottom
    ]
    return faces


class Crime3DApp:
    def __init__(self, root):
        self.root = root
        self.root.title("UNDO MISSION — 3D Crime Investigation (Python)")
        self.root.geometry(f"{WIDTH}x{HEIGHT}")
        self.root.configure(bg="#141024")

        # Top Bar
        top = tk.Frame(root, bg="#ff2e93", pady=6, padx=10)
        top.pack(fill=tk.X)

        self.lbl_case = tk.Label(top, text="", bg="#ff2e93", fg="#ffffff", font=("Segoe UI", 11, "bold"))
        self.lbl_case.pack(side=tk.LEFT)

        self.lbl_stats = tk.Label(top, text="Clues: 0/5", bg="#ffe600", fg="#044e2b", font=("Segoe UI", 10, "bold"), padx=10, pady=2)
        self.lbl_stats.pack(side=tk.RIGHT, padx=4)

        for idx in range(len(CASES)):
            tk.Button(
                top,
                text=f"Case {idx + 1}",
                bg="#00e676",
                fg="#044e2b",
                font=("Segoe UI", 9, "bold"),
                relief=tk.FLAT,
                command=lambda i=idx: self.load_case(i),
            ).pack(side=tk.RIGHT, padx=3)

        self.btn_undo = tk.Button(
            top,
            text="↩ Undo (Ctrl+Z)",
            bg="#ffffff",
            fg="#ff2e93",
            font=("Segoe UI", 9, "bold"),
            relief=tk.FLAT,
            command=self.undo_clue,
        )
        self.btn_undo.pack(side=tk.RIGHT, padx=6)

        self.btn_accuse = tk.Button(
            top,
            text="⚖️ Accuse",
            bg="#ffe600",
            fg="#044e2b",
            font=("Segoe UI", 9, "bold"),
            relief=tk.FLAT,
            state=tk.DISABLED,
            command=self.open_accuse,
        )
        self.btn_accuse.pack(side=tk.RIGHT, padx=4)

        # 3D Viewport Canvas
        self.canvas = tk.Canvas(root, bg="#141024", highlightthickness=0)
        self.canvas.pack(fill=tk.BOTH, expand=True)

        # Status / Clue Banner
        self.lbl_info = tk.Label(
            root,
            text="WASD/Arrows: Walk | Drag: Look | F/Space: Inspect Clue | Ctrl+Z: Undo",
            bg="#ffe600",
            fg="#044e2b",
            font=("Segoe UI", 10, "bold"),
            pady=5,
        )
        self.lbl_info.pack(fill=tk.X)

        # Static 3D House Geometry
        self.house_faces = []
        self._build_house()

        # Player & Case State
        self.case_idx = 0
        self.found = set()
        self.undo_stack = []
        self.cam_x, self.cam_y, self.cam_z = 0.0, 1.65, 3.6
        self.yaw, self.pitch = 0.0, -0.06
        self.keys = set()
        self.drag_last = None
        self.joy_vec = [0.0, 0.0]
        self.joy_dragging = False
        self.start_time = time.time()

        self._bind_events()
        self.load_case(0)
        self._tick()

    def _build_house(self):
        wall_cols = ["#2b2140", "#2b2140", "#241b35", "#241b35", "#1c142b", "#3a2c4f"]
        # Floor & Rug
        self.house_faces += make_box(0, -0.1, 0, 10.5, 0.2, 9.5, ["#352847"] * 6)
        self.house_faces += make_box(-0.8, 0.02, 1.4, 4.0, 0.04, 3.0, ["#9d174d"] * 6)
        # Outer Walls (low ceiling open-ish look)
        self.house_faces += make_box(0, 2.0, -4.8, 10.5, 4.0, 0.3, wall_cols)
        self.house_faces += make_box(-5.2, 2.0, 0, 0.3, 4.0, 9.5, wall_cols)
        self.house_faces += make_box(5.2, 2.0, 0, 0.3, 4.0, 9.5, wall_cols)
        # Sofa (left)
        self.house_faces += make_box(-3.5, 0.3, -1.4, 2.2, 0.6, 1.0, ["#6d28d9"] * 6)
        # Coffee table (center)
        self.house_faces += make_box(0.0, 0.45, 0.2, 1.8, 0.5, 1.0, ["#92400e"] * 6)
        # Study desk (right)
        self.house_faces += make_box(3.4, 0.5, -1.9, 2.0, 0.85, 1.0, ["#b45309"] * 6)
        # Display pedestal (center back)
        self.house_faces += make_box(0.0, 0.5, -2.5, 0.9, 1.0, 0.9, ["#475569"] * 6)
        # Safe (back left)
        self.house_faces += make_box(-4.1, 0.55, -3.4, 1.0, 1.1, 0.9, ["#334155"] * 6)

    def _bind_events(self):
        self.root.bind("<KeyPress>", self._on_key_down)
        self.root.bind("<KeyRelease>", self._on_key_up)
        self.root.bind("<Control-z>", lambda e: self.undo_clue())
        self.canvas.bind("<ButtonPress-1>", self._on_mouse_down)
        self.canvas.bind("<B1-Motion>", self._on_mouse_drag)
        self.canvas.bind("<ButtonRelease-1>", self._on_mouse_up)

    def _on_key_down(self, e):
        k = e.keysym.lower()
        self.keys.add(k)
        if k in ("f", "space"):
            self.inspect_nearest()
        elif k in ("1", "2", "3"):
            self.load_case(int(k) - 1)

    def _on_key_up(self, e):
        self.keys.discard(e.keysym.lower())

    def _on_mouse_down(self, e):
        h = self.canvas.winfo_height()
        if math.hypot(e.x - 82, e.y - (h - 82)) <= 56:
            self.joy_dragging = True
            self._update_joy(e.x, e.y, h)
        else:
            self.drag_last = (e.x, e.y)

    def _on_mouse_drag(self, e):
        h = self.canvas.winfo_height()
        if self.joy_dragging:
            self._update_joy(e.x, e.y, h)
        elif self.drag_last:
            dx = e.x - self.drag_last[0]
            dy = e.y - self.drag_last[1]
            self.yaw -= dx * 0.006
            self.pitch = max(-0.65, min(0.65, self.pitch - dy * 0.005))
            self.drag_last = (e.x, e.y)

    def _on_mouse_up(self, _e):
        self.drag_last = None
        if self.joy_dragging:
            self.joy_dragging = False
            self.joy_vec = [0.0, 0.0]

    def _update_joy(self, mx, my, h):
        cx, cy, max_r = 82, h - 82, 40.0
        dx, dy = mx - cx, my - cy
        d = math.hypot(dx, dy)
        if d > max_r:
            dx, dy = dx / d * max_r, dy / d * max_r
        self.joy_vec = [dx / max_r, dy / max_r]

    def load_case(self, idx):
        self.case_idx = idx
        self.found = set()
        self.undo_stack = []
        self.cam_x, self.cam_y, self.cam_z = 0.0, 1.65, 3.6
        self.yaw, self.pitch = 0.0, -0.06
        self.lbl_case.config(text=CASES[idx]["title"])
        self.lbl_info.config(text="Walk with WASD / Joystick. Press F or Space near glowing clues to inspect!")
        self._sync_hud()

    def inspect_nearest(self):
        clues = CASES[self.case_idx]["clues"]
        best_i, best_d = None, 2.8
        for i, (name, pos, _col, _desc) in enumerate(clues):
            if i in self.found:
                continue
            d = math.hypot(self.cam_x - pos[0], self.cam_z - pos[2])
            if d < best_d:
                best_d = d
                best_i = i
        if best_i is not None:
            self.undo_stack.append(set(self.found))
            self.found.add(best_i)
            name, _pos, _col, desc = clues[best_i]
            self.lbl_info.config(text=f"CLUE FOUND — {name}: {desc}")
            self._sync_hud()

    def undo_clue(self):
        if not self.undo_stack:
            return
        self.found = self.undo_stack.pop()
        self.lbl_info.config(text="Ctrl+Z: Undid last clue inspection.")
        self._sync_hud()

    def _sync_hud(self):
        total = len(CASES[self.case_idx]["clues"])
        self.lbl_stats.config(text=f"Clues: {len(self.found)}/{total}")
        self.btn_accuse.config(state=tk.NORMAL if len(self.found) == total else tk.DISABLED)

    def open_accuse(self):
        case = CASES[self.case_idx]
        win = tk.Toplevel(self.root)
        win.title("Accuse the Culprit")
        win.configure(bg="#ffe4f2", padx=20, pady=18)
        tk.Label(win, text="All 5 clues collected! Who is guilty?", bg="#ffe4f2", fg="#044e2b", font=("Segoe UI", 12, "bold")).pack(pady=(0, 10))

        def pick(i):
            if i == case["culprit"]:
                messagebox.showinfo("Case Solved!", f"{case['suspects'][i]} confessed! Case closed.")
                win.destroy()
            else:
                if messagebox.askyesno("Wrong Suspect!", f"{case['suspects'][i]} has an alibi! Hit Undo (Yes) to try again?"):
                    pass

        for i, s in enumerate(case["suspects"]):
            tk.Button(
                win,
                text=s,
                width=28,
                bg="#ff2e93",
                fg="#ffffff",
                font=("Segoe UI", 10, "bold"),
                pady=6,
                command=lambda idx=i: pick(idx),
            ).pack(pady=4)

    def _project_point(self, pt, w, h):
        dx = pt[0] - self.cam_x
        dy = pt[1] - self.cam_y
        dz = pt[2] - self.cam_z
        cy, sy = math.cos(self.yaw), math.sin(self.yaw)
        rx = dx * cy - dz * sy
        rz = dx * sy + dz * cy
        cp, sp = math.cos(self.pitch), math.sin(self.pitch)
        ry = dy * cp - rz * sp
        rz2 = dy * sp + rz * cp
        if rz2 <= NEAR:
            return None
        scale = FOV / rz2
        return (w * 0.5 + rx * scale, h * 0.5 - ry * scale, rz2)

    def _tick(self):
        speed = 0.085
        mx, mz = self.joy_vec[0], self.joy_vec[1]
        if "w" in self.keys or "up" in self.keys:
            mz -= 1
        if "s" in self.keys or "down" in self.keys:
            mz += 1
        if "a" in self.keys or "left" in self.keys:
            mx -= 1
        if "d" in self.keys or "right" in self.keys:
            mx += 1
        if "q" in self.keys:
            self.yaw += 0.045
        if "r" in self.keys:
            self.yaw -= 0.045

        ln = math.hypot(mx, mz)
        if ln > 0.05:
            nx, nz = mx / max(1.0, ln), mz / max(1.0, ln)
            sy, cy = math.sin(self.yaw), math.cos(self.yaw)
            self.cam_x = max(-4.6, min(4.6, self.cam_x + (nx * cy + nz * sy) * speed))
            self.cam_z = max(-4.2, min(4.2, self.cam_z + (nz * cy - nx * sy) * speed))

        self._render()
        self.root.after(16, self._tick)

    def _render(self):
        c = self.canvas
        c.delete("all")
        w = max(1, c.winfo_width())
        h = max(1, c.winfo_height())

        t = time.time() - self.start_time
        faces = list(self.house_faces)

        # Add animated 3D clue crystals
        for i, (_name, pos, col, _desc) in enumerate(CASES[self.case_idx]["clues"]):
            if i in self.found:
                continue
            bob = math.sin(t * 3.5 + i) * 0.1
            faces += make_box(pos[0], pos[1] + bob, pos[2], 0.34, 0.34, 0.34, [col] * 6)

        # Painter's algorithm sort (back to front)
        projected = []
        for pts, color in faces:
            proj = [self._project_point(p, w, h) for p in pts]
            if any(p is None for p in proj):
                continue
            avg_z = sum(p[2] for p in proj) / len(proj)
            coords = []
            for px, py, _ in proj:
                coords.extend((px, py))
            projected.append((avg_z, coords, color))

        projected.sort(key=lambda item: item[0], reverse=True)
        for _z, coords, color in projected:
            c.create_polygon(coords, fill=color, outline="#141024", width=1)

        # Draw on-screen Joystick
        jx, jy = 82, h - 82
        c.create_oval(jx - 46, jy - 46, jx + 46, jy + 46, fill="#2b2140", outline="#ffe600", width=3)
        kx = jx + self.joy_vec[0] * 32
        ky = jy + self.joy_vec[1] * 32
        c.create_oval(kx - 18, ky - 18, kx + 18, ky + 18, fill="#ff2e93", outline="#ffffff", width=2)


if __name__ == "__main__":
    root = tk.Tk()
    Crime3DApp(root)
    root.mainloop()
