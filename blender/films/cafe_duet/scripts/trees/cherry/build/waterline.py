import math, os; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'venue', 'parts', '_hull.py'), encoding='utf-8').read())
P = []
for i in range(23):
    x = -2.55 + 5.28 * i / 22; k, s = keel(x), sheer(x); t = -k / (s - k); P.append((round(x, 2), round(side(x, t)[1], 3) if t > 0 else 0.))
print(P)
