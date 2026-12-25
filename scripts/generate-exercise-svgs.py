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


def person(p, highlight=None, far=None, spine=None):
    if far:
        p = {**p, "far": far}
    if spine:
        p = {**p, "spine": spine}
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


# ================= expanded library (0019) =================

def up_arrow(x, y, h=34):
    return (f'<line x1="{x}" y1="{y}" x2="{x}" y2="{y-h}" stroke="{TEAL}" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M {x-8} {y-h+10} L {x} {y-h-2} L {x+8} {y-h+10} Z" fill="{TEAL}"/>')


def down_arrow(x, y, h=34):
    return (f'<line x1="{x}" y1="{y}" x2="{x}" y2="{y+h}" stroke="{TEAL}" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M {x-8} {y+h-10} L {x} {y+h+2} L {x+8} {y+h-10} Z" fill="{TEAL}"/>')


def front_standing(arm_l, arm_r, leg_l=None, leg_r=None, head_c=(198, 100), neck=(198, 142), hip=(198, 252)):
    if leg_l is None:
        leg_l = ((186, 326), (178, 402))
    if leg_r is None:
        leg_r = ((210, 326), (218, 402))
    return front_person(head_c, neck, hip, arm_l, arm_r, leg_l, leg_r)


# --- Warmup additions ---
ex("jumping-jacks",
   front_standing(((164, 224), (158, 292)), ((232, 224), (238, 292))),
   front_standing(((132, 148), (104, 72)), ((264, 148), (292, 72)),
                  leg_l=((164, 326), (138, 402)), leg_r=((232, 326), (258, 402))))

ex("shoulder-shrugs",
   front_standing(((162, 224), (158, 292)), ((234, 224), (238, 292))),
   front_standing(((158, 228), (154, 294)), ((238, 228), (242, 294)), head_c=(198, 114), neck=(198, 156), hip=(198, 258))
   + up_arrow(138, 210) + up_arrow(258, 210))

ex("torso-twists",
   front_standing(((118, 165), (56, 170)), ((278, 165), (340, 170))),
   front_standing(((238, 192), (292, 208)), ((256, 186), (308, 198)), head_c=(208, 102)))

ex("wrist-circles",
   front_standing(((172, 224), (168, 292)), ((224, 200), (252, 176))),
   front_standing(((172, 224), (168, 292)), ((224, 200), (252, 176)))
   + '<circle cx="258" cy="170" r="24" fill="none" stroke="#0F766E" stroke-width="4" stroke-dasharray="7 6"/><path d="M 258 146 L 250 158 L 266 158 Z" fill="#0F766E"/>')

# --- Mobility additions ---
ex("chest-opener",
   front_standing(((168, 226), (176, 294)), ((228, 226), (220, 294))),
   front_standing(((148, 232), (196, 288)), ((248, 232), (200, 288)), head_c=(198, 92)))

ex("cross-body-shoulder-stretch",
   front_standing(((164, 224), (160, 292)), ((232, 224), (236, 292))),
   front_standing(((158, 214), (138, 188)), ((214, 162), (104, 176)), head_c=(206, 100)))

ex("seated-hamstring-stretch",
   person(dict(head=(158, 222), shoulder=(154, 262), hip=(150, 356), knee=(238, 384), ankle=(328, 396), elbow=(150, 318), wrist=(148, 392)),
          far=dict(knee=(176, 332), ankle=(152, 398), elbow=(138, 318), wrist=(136, 392))),
   person(dict(head=(242, 282), shoulder=(216, 298), hip=(150, 356), knee=(238, 384), ankle=(328, 396), elbow=(262, 334), wrist=(302, 374)),
          far=dict(knee=(176, 332), ankle=(152, 398), elbow=(228, 330), wrist=(258, 372))),
   mat(), mat())

ex("standing-calf-stretch",
   person(dict(head=(286, 176), shoulder=(262, 216), hip=(206, 284), knee=(252, 336), ankle=(296, 404), elbow=(288, 228), wrist=(340, 214)),
          far=dict(knee=(196, 330), ankle=(168, 404), elbow=(302, 238), wrist=(342, 224))),
   person(dict(head=(274, 188), shoulder=(250, 228), hip=(192, 292), knee=(244, 338), ankle=(300, 404), elbow=(282, 240), wrist=(342, 226)),
          far=dict(knee=(182, 334), ankle=(150, 404), elbow=(296, 250), wrist=(344, 236))),
   wall(), wall())

ex("childs-pose",
   person(dict(head=(162, 222), shoulder=(158, 264), hip=(150, 334), knee=(214, 402), ankle=(126, 410), elbow=(172, 302), wrist=(188, 338))),
   person(dict(head=(272, 380), shoulder=(238, 362), hip=(150, 332), knee=(212, 402), ankle=(124, 410), elbow=(296, 398), wrist=(350, 404))),
   mat(), mat())

# --- Pushup additions ---
ex("decline-pushup",
   person(dict(head=(296, 332), shoulder=(262, 338), hip=(172, 316), knee=(128, 308), ankle=(98, 302), elbow=(268, 362), wrist=(274, 404))),
   person(dict(head=(298, 362), shoulder=(260, 362), hip=(174, 334), knee=(130, 320), ankle=(100, 306), elbow=(246, 380), wrist=(276, 404))),
   chair(x=44, seat_y=292), chair(x=44, seat_y=292))

ex("pike-pushup",
   person(dict(head=(278, 282), shoulder=(260, 262), hip=(158, 178), knee=(114, 290), ankle=(94, 402), elbow=(276, 332), wrist=(292, 404))),
   person(dict(head=(280, 338), shoulder=(256, 302), hip=(156, 188), knee=(112, 294), ankle=(94, 402), elbow=(262, 352), wrist=(292, 404))),
   mat(), mat())

# --- Strength additions ---
ex("forearm-plank",
   person(plank()),
   person(dict(head=(292, 282), shoulder=(252, 298), hip=(138, 318), knee=(88, 356), ankle=(48, 398), elbow=(254, 402), wrist=(302, 404), far=dict(elbow=(242, 408), wrist=(290, 408)))),
   mat(), mat())

ex("side-plank",
   person(dict(head=(186, 294), shoulder=(168, 326), hip=(216, 344), knee=(206, 392), ankle=(166, 404), elbow=(172, 268), wrist=(178, 210)),
          far=dict(knee=(230, 354), ankle=(212, 400), elbow=(152, 398), wrist=(202, 402))),
   person(dict(head=(188, 292), shoulder=(170, 324), hip=(238, 334), knee=(284, 338), ankle=(326, 340), elbow=(178, 268), wrist=(184, 208)),
          far=dict(knee=(284, 346), ankle=(324, 350), elbow=(154, 400), wrist=(204, 402))),
   mat(), mat())

ex("dead-bug",
   person(dict(head=(84, 372), shoulder=(112, 384), hip=(198, 392), knee=(212, 330), ankle=(218, 272), elbow=(126, 318), wrist=(132, 252))),
   person(dict(head=(84, 372), shoulder=(112, 384), hip=(198, 392), knee=(262, 378), ankle=(324, 390), elbow=(104, 312), wrist=(82, 262))),
   mat(), mat())

ex("reverse-lunge",
   person(standing()),
   person(dict(head=(210, 168), shoulder=(204, 208), hip=(196, 284), knee=(244, 330), ankle=(242, 404), elbow=(218, 268), wrist=(232, 320)),
          far=dict(knee=(142, 332), ankle=(104, 398), elbow=(192, 268), wrist=(202, 318))))

ex("sumo-squat",
   front_standing(((164, 224), (160, 292)), ((232, 224), (236, 292)),
                  leg_l=((170, 326), (132, 402)), leg_r=((226, 326), (264, 402))),
   front_standing(((168, 276), (196, 312)), ((228, 276), (200, 312)),
                  leg_l=((152, 340), (118, 402)), leg_r=((244, 340), (278, 402)),
                  head_c=(198, 138), neck=(198, 178), hip=(198, 292)))

step_prop = '<rect x="236" y="338" width="118" height="72" rx="6" fill="#C9BBA3"/><line x1="236" y1="338" x2="354" y2="338" stroke="#A68F6D" stroke-width="4"/>'
ex("step-up",
   person(dict(head=(232, 196), shoulder=(226, 240), hip=(220, 300), knee=(272, 300), ankle=(278, 340), elbow=(238, 296), wrist=(252, 346)),
          far=dict(knee=(204, 340), ankle=(196, 404), elbow=(214, 296), wrist=(224, 346))),
   person(dict(head=(252, 118), shoulder=(248, 162), hip=(254, 228), knee=(272, 282), ankle=(278, 340), elbow=(260, 218), wrist=(274, 268)),
          far=dict(knee=(292, 282), ankle=(298, 340), elbow=(236, 218), wrist=(250, 268))),
   step_prop, step_prop)

ex("standing-calf-raise",
   person(dict(head=(292, 176), shoulder=(268, 216), hip=(240, 284), knee=(244, 342), ankle=(248, 404), elbow=(296, 228), wrist=(340, 214)),
          far=dict(knee=(258, 342), ankle=(262, 404), elbow=(308, 238), wrist=(342, 224))),
   person(dict(head=(292, 170), shoulder=(268, 210), hip=(240, 278), knee=(246, 334), ankle=(252, 386), elbow=(296, 222), wrist=(340, 210)),
          far=dict(knee=(260, 334), ankle=(266, 386), elbow=(308, 232), wrist=(342, 220)))
   + up_arrow(232, 378, 30) + up_arrow(282, 378, 30),
   wall(), wall())

ex("chair-dips",
   person(dict(head=(262, 168), shoulder=(244, 212), hip=(254, 262), knee=(300, 330), ankle=(330, 402), elbow=(232, 262), wrist=(224, 306))),
   person(dict(head=(264, 196), shoulder=(246, 240), hip=(256, 302), knee=(302, 340), ankle=(330, 402), elbow=(222, 302), wrist=(224, 306))),
   chair(), chair())

ex("superman",
   person(dict(head=(312, 384), shoulder=(268, 392), hip=(168, 398), knee=(104, 404), ankle=(52, 408), elbow=(312, 400), wrist=(348, 404))),
   person(dict(head=(308, 352), shoulder=(264, 366), hip=(168, 382), knee=(106, 362), ankle=(56, 338), elbow=(304, 356), wrist=(344, 334)),
          far=dict(knee=(112, 390), ankle=(66, 378), elbow=(308, 384), wrist=(342, 376))),
   mat(), mat())

ex("wall-sit",
   person(dict(head=(214, 104), shoulder=(210, 150), hip=(206, 238), knee=(204, 320), ankle=(208, 404), elbow=(222, 220), wrist=(230, 288))),
   person(dict(head=(140, 188), shoulder=(132, 232), hip=(128, 326), knee=(216, 322), ankle=(222, 406), elbow=(146, 292), wrist=(152, 352))),
   '<rect x="96" y="80" width="16" height="330" fill="#C9BBA3"/><line x1="112" y1="80" x2="112" y2="410" stroke="#A68F6D" stroke-width="3"/>',
   '<rect x="96" y="80" width="16" height="330" fill="#C9BBA3"/><line x1="112" y1="80" x2="112" y2="410" stroke="#A68F6D" stroke-width="3"/>')

# --- Rehab additions ---
ex("quad-set",
   person(dict(head=(84, 374), shoulder=(112, 386), hip=(198, 394), knee=(268, 396), ankle=(332, 400), elbow=(152, 406), wrist=(198, 408))),
   person(dict(head=(84, 374), shoulder=(112, 386), hip=(198, 392), knee=(268, 392), ankle=(332, 400), elbow=(152, 406), wrist=(198, 408)))
   + down_arrow(268, 336, 30),
   mat(), mat())

ex("heel-slide",
   person(dict(head=(84, 376), shoulder=(112, 388), hip=(198, 394), knee=(262, 398), ankle=(326, 402), elbow=(152, 408), wrist=(198, 410))),
   person(dict(head=(84, 376), shoulder=(112, 388), hip=(198, 392), knee=(232, 332), ankle=(238, 402), elbow=(152, 408), wrist=(198, 410))),
   mat(), mat())

ex("straight-leg-raise",
   person(dict(head=(84, 376), shoulder=(112, 388), hip=(198, 394), knee=(264, 398), ankle=(328, 402), elbow=(152, 408), wrist=(198, 410))),
   person(dict(head=(84, 376), shoulder=(112, 388), hip=(198, 394), knee=(268, 322), ankle=(330, 254), elbow=(152, 408), wrist=(198, 410)),
          far=dict(knee=(210, 340), ankle=(212, 402), elbow=(140, 406), wrist=(186, 408))),
   mat(), mat())

ex("clamshell",
   person(dict(head=(88, 356), shoulder=(122, 366), hip=(192, 374), knee=(244, 362), ankle=(238, 398), elbow=(164, 388), wrist=(210, 398))),
   person(dict(head=(88, 356), shoulder=(122, 366), hip=(192, 374), knee=(244, 362), ankle=(238, 398), elbow=(164, 388), wrist=(210, 398)),
          far=dict(knee=(238, 308), ankle=(232, 366), elbow=(176, 392), wrist=(222, 402))),
   mat(), mat())

ex("standing-hip-abduction",
   front_standing(((164, 224), (160, 292)), ((232, 224), (236, 292))),
   front_standing(((164, 224), (160, 292)), ((244, 250), (292, 282)),
                  leg_l=((186, 326), (180, 402)), leg_r=((226, 302), (288, 336))))

ex("chin-tuck",
   person(dict(head=(206, 100), shoulder=(178, 152), hip=(174, 240), knee=(172, 320), ankle=(176, 404), elbow=(186, 222), wrist=(192, 292))),
   person(dict(head=(188, 102), shoulder=(178, 152), hip=(174, 240), knee=(172, 320), ankle=(176, 404), elbow=(186, 222), wrist=(192, 292)))
   + '<path d="M 238 96 L 222 102" stroke="#0F766E" stroke-width="5" stroke-linecap="round"/><path d="M 232 90 L 220 102 L 232 114 Z" fill="#0F766E"/>')

ex("pelvic-tilt",
   person(dict(head=(84, 372), shoulder=(112, 384), hip=(196, 376), knee=(246, 330), ankle=(250, 404), elbow=(152, 404), wrist=(198, 406)), spine=(152, 392)),
   person(dict(head=(84, 372), shoulder=(112, 384), hip=(196, 394), knee=(246, 330), ankle=(250, 404), elbow=(152, 404), wrist=(198, 406)), spine=(152, 400))
   + down_arrow(196, 330, 26),
   mat(), mat())

ex("wall-slide",
   front_standing(((164, 196), (164, 150)), ((232, 196), (232, 150))),
   front_standing(((162, 170), (166, 96)), ((234, 170), (230, 96)), head_c=(198, 106)))

# --- Balance additions ---
ex("single-leg-stand",
   front_standing(((120, 170), (66, 176)), ((276, 170), (330, 176))),
   front_standing(((120, 170), (66, 176)), ((276, 170), (330, 176)),
                  leg_l=((186, 326), (180, 402)), leg_r=((218, 312), (238, 352))))

ex("tandem-stand",
   front_standing(((124, 176), (76, 190)), ((272, 176), (320, 190)),
                  leg_l=((186, 326), (172, 402)), leg_r=((210, 326), (226, 402))),
   person(dict(head=(190, 96), shoulder=(186, 142), hip=(182, 232), knee=(196, 320), ankle=(202, 404), elbow=(140, 176), wrist=(96, 186)),
          far=dict(knee=(176, 320), ankle=(176, 406), elbow=(224, 176), wrist=(268, 168))))

ex("heel-toe-walk",
   person(dict(head=(196, 100), shoulder=(192, 146), hip=(188, 234), knee=(200, 318), ankle=(206, 404), elbow=(204, 214), wrist=(212, 280))),
   person(dict(head=(200, 98), shoulder=(196, 144), hip=(192, 232), knee=(238, 300), ankle=(258, 398), elbow=(182, 212), wrist=(172, 278)),
          far=dict(knee=(168, 322), ankle=(132, 396), elbow=(216, 214), wrist=(228, 282))))

# --- Breathing additions ---
ex("diaphragmatic-breathing",
   person(dict(head=(84, 366), shoulder=(112, 380), hip=(196, 392), knee=(248, 332), ankle=(254, 404), elbow=(158, 372), wrist=(186, 386))),
   person(dict(head=(84, 366), shoulder=(112, 380), hip=(196, 392), knee=(248, 332), ankle=(254, 404), elbow=(158, 364), wrist=(188, 378)), spine=(152, 384)),
   mat(), mat())

ex("box-breathing",
   seated(False),
   seated(True) + '<rect x="132" y="150" width="132" height="150" rx="10" fill="none" stroke="#0F766E" stroke-width="4" stroke-dasharray="10 8"/>')

ex("pursed-lip-breathing",
   front_standing(((164, 240), (154, 302)), ((232, 240), (242, 302)), head_c=(198, 98), neck=(198, 140), hip=(198, 252)),
   front_standing(((170, 246), (162, 304)), ((226, 246), (234, 304)), head_c=(204, 112), neck=(200, 152), hip=(196, 256))
   + '<path d="M 226 118 q 22 -6 34 2 M 228 132 q 20 -4 30 4" fill="none" stroke="#0F766E" stroke-width="4" stroke-linecap="round"/>')

# --- Cool-down additions ---
ex("standing-forward-fold",
   person(standing()),
   person(dict(head=(250, 348), shoulder=(230, 320), hip=(174, 242), knee=(180, 324), ankle=(184, 404), elbow=(240, 366), wrist=(232, 332))))

ex("neck-side-stretch",
   front_standing(((164, 224), (160, 292)), ((232, 224), (236, 292))),
   front_standing(((164, 224), (160, 292)), ((238, 232), (264, 296)), head_c=(222, 112), neck=(204, 150)))

ex("cobra-stretch",
   person(dict(head=(312, 388), shoulder=(268, 394), hip=(168, 400), knee=(104, 406), ankle=(52, 410), elbow=(312, 406), wrist=(344, 408))),
   person(dict(head=(304, 318), shoulder=(264, 340), hip=(168, 396), knee=(104, 404), ankle=(52, 408), elbow=(284, 386), wrist=(292, 406))),
   mat(), mat())


def main():
    os.makedirs(OUT, exist_ok=True)
    for slug, content in EXERCISES.items():
        path = os.path.join(OUT, slug + ".svg")
        with open(path, "w", encoding="utf-8") as f:
            f.write(content)
        print("wrote", path, len(content), "bytes")


if __name__ == "__main__":
    main()
