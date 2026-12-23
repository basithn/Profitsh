# Profitsh mark: white fish with a rising amber profit line that ends in a back fin. Canvas 1024, mark centred.
TEAL='#0B6E8A'; TEAL_D='#084F63'; AMBER='#F5B335'; WHITE='#FFFFFF'

def fish(fill=WHITE):
    # body: nose at right, tail joint at left
    body = ("M 778 512 C 730 392, 560 350, 452 398 C 410 417, 382 446, 352 480 "
            "L 352 544 C 382 578, 410 607, 452 626 C 560 674, 730 632, 778 512 Z")
    tail = ("M 384 488 C 334 452, 292 424, 244 396 C 262 440, 270 478, 270 512 "
            "C 270 546, 262 584, 244 628 C 292 600, 334 572, 384 536 Z")
    return f'<path d="{body}" fill="{fill}"/><path d="{tail}" fill="{fill}"/>'

FIN = "M 668 410 C 640 360, 600 318, 548 296 C 566 336, 572 372, 556 412 Z"


def fin(color=AMBER):
    # The profit line ends in a swept-back fin on the fish's back.
    return f'<path d="{FIN}" fill="{color}" stroke="{color}" stroke-width="10" stroke-linejoin="round"/>'


def trend_line(color=AMBER, w=34):
    pts = "392,566 480,514 548,548 604,420"
    return (f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="{w}" '
            f'stroke-linecap="round" stroke-linejoin="round"/>')


def trend(color=AMBER, w=34):
    return trend_line(color, w) + fin(color)

def eye(color=TEAL_D):
    return f'<circle cx="712" cy="512" r="20" fill="{color}"/>'

def mark(scale=1.0, dx=0, dy=0, fish_fill=WHITE, line=AMBER, eyec=TEAL_D):
    s=scale; tx=512-512*s+dx; ty=512-512*s+dy
    return f'<g transform="translate({tx},{ty}) scale({s})">{fish(fish_fill)}{trend(line)}{eye(eyec)}</g>'

BG = (f'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
      f'<stop offset="0" stop-color="#0E86A6"/><stop offset="1" stop-color="{TEAL_D}"/></linearGradient></defs>')

def svg(inner, w=1024, h=1024, bg=None):
    b = f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{BG}{b}{inner}</svg>'
