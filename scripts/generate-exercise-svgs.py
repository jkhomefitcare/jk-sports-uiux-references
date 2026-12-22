#!/usr/bin/env python3
"""Generate consistent start->end exercise illustration SVGs.

Flat physiotherapy-style diagrams plotted from joint coordinates so every
pose/prop (wall, bench, chair, mat) is anatomically deliberate. Output:
public/exercises/<slug>.svg (two panels: START left, END right).
Re-run after editing poses: python scripts/generate-exercise-svgs.py
"""
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "exercises")
W, H = 840, 462
PANEL_W, PANEL_H, GAP = 395, 462, 45
FLOOR = 410

BG = "#F7F5F0"
INK = "#12403B"
TEAL = "#0F766E"
TEAL_DARK = "#115E59"
FAR = "#A9C6BE"
SKIN = "#EFC39B"
HAIR = "#2B2B2B"
PROP = "#C9BBA3"
PROP_DARK = "#A68F6D"
MAT = "#D8E8E2"
HIGHLIGHT = "#F59E0B"


def pts(points):
    return " ".join(f"{x},{y}" for x, y in points)


def line(points, color=TEAL, width=13, opacity=1.0):
    return (f'<polyline points="{pts(points)}" fill="none" stroke="{color}" '
            f'stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round" opacity="{opacity}"/>')


def seg(a, b, color, width):
    return line([a, b], color, width)


def head(cx, cy, facing=1):
    # head circle + hair cap (top/back half) + eye dot toward facing side
    return (
        f'<circle cx="{cx}" cy="{cy}" r="18" fill="{SKIN}"/>'
        f'<path d="M {cx-18} {cy+1} A 18 18 0 0 1 {cx+18} {cy+1} Z" fill="{HAIR}"/>'
        f'<circle cx="{cx+facing*8}" cy="{cy+3}" r="2.4" fill="{HAIR}"/>'
    )


def offset(p, dx=-10, dy=-4):
    return (p[0] + dx, p[1] + dy)


def person(p, highlight=None):
    """Side-view figure from joint points (panel-local coords).

    p keys: head, shoulder, hip, elbow, wrist, knee, ankle;
    optional: spine (mid-back point), far (dict of far-side overrides).
    """
    out = []
    # (highlight argument kept for call-site compatibility; a soft blob read
    # as a stray egg in QA, so diagrams stay clean without it)
    far = p.get("far", {})
    # far limbs (lighter, offset behind)
    out.append(line([offset(p["hip"]), far.get("knee", offset(p["knee"])), far.get("ankle", offset(p["ankle"]))], FAR, 13))
    out.append(line([offset(p["shoulder"]), far.get("elbow", offset(p["elbow"])), far.get("wrist", offset(p["wrist"]))], FAR, 12))
    # near leg
    out.append(line([p["hip"], p["knee"], p["ankle"]], TEAL_DARK, 16))
    # torso (optionally via a spine point for cat-cow curve)
    torso = [p["hip"], p["spine"], p["shoulder"]] if "spine" in p else [p["hip"], p["shoulder"]]
    out.append(line(torso, INK, 22))
    # neck joins head to shoulder (no floating heads)
    out.append(line([p["shoulder"], (p["head"][0] - p.get("facing", 1) * 4, p["head"][1] + 10)], SKIN, 11))
    # near arm
    out.append(line([p["shoulder"], p["elbow"], p["wrist"]], TEAL, 13))
    out.append(head(*p["head"], facing=p.get("facing", 1)))
    return "\n".join(out)


def mat(x=40, y=FLOOR - 4, w=300):
    return f'<rect x="{x}" y="{y}" width="{w}" height="12" rx="6" fill="{MAT}"/>'


def wall(x=352):
    return (f'<rect x="{x}" y="80" width="16" height="{FLOOR-80}" fill="{PROP}"/>'
            f'<line x1="{x}" y1="80" x2="{x}" y2="{FLOOR}" stroke="{PROP_DARK}" stroke-width="3"/>')


def bench(x=250, top=300):
    return (f'<rect x="{x}" y="{top}" width="125" height="16" rx="6" fill="{PROP}"/>'
            f'<rect x="{x+10}" y="{top+16}" width="12" height="{FLOOR-top-16}" fill="{PROP_DARK}"/>'
            f'<rect x="{x+103}" y="{top+16}" width="12" height="{FLOOR-top-16}" fill="{PROP_DARK}"/>')


def chair(x=70, seat_y=305):
    return (f'<rect x="{x}" y="{seat_y}" width="105" height="13" rx="5" fill="{PROP}"/>'
            f'<rect x="{x}" y="185" width="13" height="{seat_y-185+13}" rx="5" fill="{PROP}"/>'
            f'<rect x="{x+8}" y="{seat_y+13}" width="10" height="{FLOOR-seat_y-13}" fill="{PROP_DARK}"/>'
            f'<rect x="{x+87}" y="{seat_y+13}" width="10" height="{FLOOR-seat_y-13}" fill="{PROP_DARK}"/>')


def front_person(head_c, neck, hip, arm_l, arm_r, leg_l, leg_r, seated=False):
    """Simple front-view figure. arm/leg tuples are (elbow,wrist)/(knee,ankle)."""
    out = [line([ (hip[0]-6, hip[1]), leg_l[0], leg_l[1] ], TEAL_DARK, 14),
           line([ (hip[0]+6, hip[1]), leg_r[0], leg_r[1] ], TEAL, 14),
           line([hip, neck], INK, 21),
           line([neck, (head_c[0], head_c[1] + 12)], SKIN, 11),
           line([(neck[0]-14, neck[1]+12), arm_l[0], arm_l[1]], TEAL, 11),
           line([(neck[0]+14, neck[1]+12), arm_r[0], arm_r[1]], TEAL, 11),
           head(head_c[0], head_c[1], facing=1)]
    return "\n".join(out)


def panel(idx, label, body, props=""):
    x0 = 5 + idx * (PANEL_W + GAP)
    return f'''<g transform="translate({x0},0)">
<rect x="0" y="0" width="{PANEL_W}" height="{PANEL_H}" rx="18" fill="{BG}"/>
<text x="20" y="42" font-family="Arial, sans-serif" font-size="17" font-weight="700" letter-spacing="3" fill="{TEAL}">{label}</text>
<line x1="18" y1="{FLOOR}" x2="{PANEL_W-18}" y2="{FLOOR}" stroke="#D8D2C4" stroke-width="3"/>
{props}
{body}
</g>'''


def arrow():
    x1, x2, y = PANEL_W + 12, PANEL_W + GAP - 10, 250
    return (f'<line x1="{x1}" y1="{y}" x2="{x2-8}" y2="{y}" stroke="{TEAL}" stroke-width="4" stroke-linecap="round"/>'
            f'<path d="M {x2-10} {y-8} L {x2+2} {y} L {x2-10} {y+8} Z" fill="{TEAL}"/>')


def svg(left_body, right_body, left_props="", right_props=""):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img">
{panel(0, "START", left_body, left_props)}
{panel(1, "END", right_body, right_props)}
{arrow()}
</svg>
'''


# ---- pose helpers (side view, facing right) ----
def standing(arm="down"):
    p = dict(head=(182, 104), shoulder=(176, 150), hip=(172, 238), knee=(168, 318), ankle=(172, 402))
    if arm == "down":
        p.update(elbow=(170, 222), wrist=(176, 292))
    elif arm == "prayer":
        p.update(elbow=(222, 222), wrist=(190, 178))
    elif arm == "forward":
        p.update(elbow=(218, 215), wrist=(262, 225))
    return p


def plank(knee=False, end=False):
    if not knee:
        base = dict(ankle=(48, 392)) if end else dict(ankle=(45, 395))
        if end:
            base.update(head=(282, 252), shoulder=(248, 258), hip=(138, 272), knee=(88, 332), elbow=(228, 322), wrist=(262, 398))
        else:
            base.update(head=(288, 202), shoulder=(252, 212), hip=(140, 238), knee=(92, 318), elbow=(256, 302), wrist=(260, 398))
        return base
    if end:
        return dict(head=(292, 238), shoulder=(260, 248), hip=(192, 282), knee=(152, 398), ankle=(98, 408), elbow=(238, 324), wrist=(268, 400))
    return dict(head=(294, 222), shoulder=(262, 238), hip=(194, 282), knee=(154, 400), ankle=(100, 410), elbow=(264, 318), wrist=(266, 400))


EXERCISES = {}

def ex(slug, left, right, lp="", rp=""):
    EXERCISES[slug] = svg(left, right, lp, rp)


# Wall Push-up (wall prop at right of each panel)
wp_start = person(dict(head=(270, 180), shoulder=(248, 202), hip=(180, 262), knee=(132, 332), ankle=(92, 404), elbow=(300, 198), wrist=(346, 198)))
wp_end = person(dict(head=(298, 210), shoulder=(268, 230), hip=(188, 282), knee=(138, 340), ankle=(96, 406), elbow=(264, 260), wrist=(348, 214)))
ex("wall-pushup", wp_start, wp_end, wall(), wall())

# Incline Push-up (bench prop)
ip_start = person(dict(head=(262, 228), shoulder=(240, 248), hip=(162, 308), knee=(118, 356), ankle=(84, 402), elbow=(252, 274), wrist=(262, 300)), highlight=(244, 260, 30, 22))
ip_end = person(dict(head=(268, 262), shoulder=(242, 282), hip=(166, 322), knee=(120, 362), ankle=(86, 404), elbow=(232, 308), wrist=(264, 302)), highlight=(246, 292, 30, 22))
ex("incline-pushup", ip_start, ip_end, bench(), bench())

# Knee Push-up
ex("knee-pushup", person(plank(knee=True), highlight=(264, 250, 30, 22)), person(plank(knee=True, end=True), highlight=(266, 262, 30, 22)), mat(), mat())

# Standard Push-up
ex("standard-pushup", person(plank(), highlight=(256, 224, 30, 22)), person(plank(end=True), highlight=(256, 272, 30, 22)), mat(), mat())

# Bodyweight Squat
sq_start = person(standing())
sq_end = person(dict(head=(176, 178), shoulder=(168, 218), hip=(142, 302), knee=(212, 322), ankle=(178, 402), elbow=(218, 232), wrist=(264, 248)), highlight=(150, 300, 34, 28))
ex("bodyweight-squat", sq_start, sq_end)

# Sit-to-Stand (chair prop)
ss_start = person(dict(head=(178, 168), shoulder=(172, 208), hip=(158, 292), knee=(184, 318), ankle=(192, 402), elbow=(192, 262), wrist=(182, 302)))
ss_end = person(dict(head=(238, 102), shoulder=(232, 150), hip=(228, 238), knee=(224, 318), ankle=(228, 402), elbow=(226, 222), wrist=(232, 292)))
ex("sit-to-stand", ss_start, ss_end, chair(), chair())

# Glute Bridge
gb_start = person(dict(head=(82, 376), shoulder=(112, 388), hip=(192, 398), knee=(248, 340), ankle=(252, 404), elbow=(150, 410), wrist=(196, 412)))
gb_end = person(dict(head=(82, 376), shoulder=(116, 382), hip=(196, 298), knee=(250, 332), ankle=(252, 404), elbow=(154, 404), wrist=(198, 408)), highlight=(210, 310, 36, 26))
ex("glute-bridge", gb_start, gb_end, mat(), mat())

# Bird-Dog (all fours -> opposite arm/leg extended)
bd_start = person(dict(head=(292, 252), shoulder=(256, 262), hip=(142, 268), knee=(146, 402), ankle=(104, 414), elbow=(258, 332), wrist=(260, 402)))
bd_end = person(dict(head=(292, 252), shoulder=(256, 262), hip=(142, 268), knee=(102, 272), ankle=(56, 274), elbow=(292, 264), wrist=(334, 264)), highlight=(205, 268, 46, 20))
ex("bird-dog", bd_start, bd_end, mat(), mat())

# Cat-Cow
cc_start = person(dict(head=(296, 236), shoulder=(256, 274), spine=(200, 296), hip=(148, 282), knee=(148, 402), ankle=(106, 414), elbow=(258, 338), wrist=(260, 402)))
cc_end = person(dict(head=(290, 288), shoulder=(256, 272), spine=(200, 228), hip=(148, 282), knee=(148, 402), ankle=(106, 414), elbow=(258, 338), wrist=(260, 402)))
ex("cat-cow", cc_start, cc_end, mat(), mat())

# March in Place
m_end_pose = dict(head=(184, 102), shoulder=(178, 150), hip=(174, 238), knee=(232, 262), ankle=(228, 334), elbow=(222, 208), wrist=(240, 176))
# standing leg stays straight via far override
m_end_pose["far"] = dict(knee=(150, 318), ankle=(150, 402), elbow=(150, 222), wrist=(150, 292))
ex("march-in-place", person(standing()), person(m_end_pose))

# Arm Circles (front view)
ac_start = front_person((198, 100), (198, 142), (198, 252),
                        ((118, 158), (58, 164)), ((278, 158), (338, 164)),
                        ((186, 326), (178, 402)), ((210, 326), (218, 402)))
ac_end = front_person((198, 100), (198, 142), (198, 252),
                      ((128, 96), (118, 44)), ((268, 96), (278, 44)),
                      ((186, 326), (178, 402)), ((210, 326), (218, 402)))
ac_arrow = '<path d="M 96 44 A 60 60 0 0 1 152 30" fill="none" stroke="#0F766E" stroke-width="4" stroke-linecap="round"/>'
ex("arm-circles", ac_start, ac_end + ac_arrow)

# Deep Breathing (front seated, cross-legged)
def seated(expanded=False):
    hip = (198, 332)
    neck = (198, 222 if expanded else 232)
    head_c = (198, 182 if expanded else 192)
    shoulder_y = neck[1] + 14
    arm_l = ((148, 300), (128, 344)) if not expanded else ((144, 296), (124, 340))
    arm_r = ((248, 300), (268, 344)) if not expanded else ((252, 296), (272, 340))
    body = front_person(head_c, neck, hip, arm_l, arm_r,
                        ((108, 388), (192, 398)), ((288, 388), (204, 398)))
    # torso widening hint when expanded: two soft chest arcs
    if expanded:
        body += (f'<path d="M 168 252 Q 198 238 228 252" fill="none" stroke="{TEAL}" stroke-width="5" stroke-linecap="round"/>'
                 f'<path d="M 150 210 Q 132 196 118 208" fill="none" stroke="{TEAL}" stroke-width="4" stroke-linecap="round" opacity="0.7"/>'
                 f'<path d="M 246 210 Q 264 196 278 208" fill="none" stroke="{TEAL}" stroke-width="4" stroke-linecap="round" opacity="0.7"/>')
    return body + f'<ellipse cx="198" cy="402" rx="120" ry="12" fill="{MAT}"/>'

ex("deep-breathing", seated(False), seated(True))

# Suryanamaskar (prayer -> forward fold)
ex("suryanamaskar", person(standing(arm="prayer")),
    person(dict(head=(252, 346), shoulder=(232, 318), hip=(172, 240), knee=(176, 322), ankle=(180, 402), elbow=(238, 362), wrist=(246, 408))))


def main():
    os.makedirs(OUT, exist_ok=True)
    for slug, content in EXERCISES.items():
        path = os.path.join(OUT, slug + ".svg")
        with open(path, "w", encoding="utf-8") as f:
            f.write(content)
        print("wrote", path, len(content), "bytes")


if __name__ == "__main__":
    main()
