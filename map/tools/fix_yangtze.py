"""第11步测试发现：草图里长江线把三个城镇放错了岸。
安庆（应在北岸）、武穴（应在北岸）、马当（应在南岸）。
做法：长江线沿这一格的边绕过去的那一段，改成从这一格的另一侧绕过去，这一格就换了岸。
只在长江线还从错的一侧经过时才改，重复运行不会再改回去。
用法：python3 fix_yangtze.py（直接改 map/hexmap-widget.jsx）"""
import math, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
W = os.path.join(HERE, '..', 'hexmap-widget.jsx')
R = 10 / math.sqrt(3); D = 10; CW = 1.5 * R; S, OX, OY = 1.95, 40, 76
# 格号 → 长江线现在错误经过的那条边对面的格（用来判断是否已经改过）
FIX = {'3721': '3720', '3226': '3327', '2028': '2128'}


def cr(h): return int(h[:2]) - 1, int(h[2:]) - 1


def verts(h):
    c, r = cr(h)
    cx, cy = R + c * CW, D / 2 + r * D + (D / 2 if c % 2 else 0)
    return [(OX + S * (cx + R * math.cos(math.radians(60 * k))), OY + S * (cy + R * math.sin(math.radians(60 * k)))) for k in range(6)]


def near(p, q): return abs(p[0] - q[0]) < 1.6 and abs(p[1] - q[1]) < 1.6


def which(p, vs):
    for i, v in enumerate(vs):
        if near(p, v): return i
    return None


def main():
    src = open(W, encoding='utf-8').read()
    m = re.search(r"(data-claude-anchor='yangtze'><path d=')([^']*)(')", src)
    nums = [float(v) for v in re.findall(r'-?\d+\.?\d*', m.group(2))]
    pts = [(nums[i], nums[i + 1]) for i in range(0, len(nums), 2)]
    for h, wrong in FIX.items():
        vs, ws = verts(h), verts(wrong)
        shared = [i for i, v in enumerate(vs) if any(near(v, w) for w in ws)]
        idx = [which(p, vs) for p in pts]
        on = [i for i, k in enumerate(idx) if k is not None]
        run = [k for k in on if k >= on[0]]
        # 连续一段
        seg = [on[0]]
        for k in on[1:]:
            if k == seg[-1] + 1: seg.append(k)
        if not all(any(idx[i] == s for i in seg) for s in shared):
            print(h, '已经在正确一岸，不改'); continue
        a, b = idx[seg[0]], idx[seg[-1]]
        used = [idx[i] for i in seg]
        step = 1 if (used[1] - used[0]) % 6 == 1 else -1
        arc = [a]; k = a
        while k != b:
            k = (k - step) % 6; arc.append(k)
        new = [(round(vs[k][0]), round(vs[k][1])) for k in arc]
        pts = pts[:seg[0]] + new + pts[seg[-1] + 1:]
        print(h, '改到另一岸：原来经过', len(seg) - 1, '条边，现在', len(arc) - 1, '条')
    d = 'M' + 'L'.join('%d %d' % (round(x), round(y)) for x, y in pts)
    src = src[:m.start(2)] + d + src[m.end(2):]
    open(W, 'w', encoding='utf-8').write(src)


if __name__ == '__main__':
    main()
