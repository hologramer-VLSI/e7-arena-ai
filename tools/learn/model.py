"""실전 판에서 배우는 조합 승률 모델 (표준 라이브러리만 사용).

logit P(A 승) = Σ_{a∈A} h[a] − Σ_{b∈B} h[b]                 영웅 기본 세기
              + Σ_{쌍⊂A} s[쌍] − Σ_{쌍⊂B} s[쌍]                 같은 팀 시너지
              + Σ_{a∈A,b∈B} x[a,b]   (x[a,b] = −x[b,a])         맞대결 상성
              + f · (A가 선픽이면 +1, B가 선픽이면 −1, 모름 0)

L2 규제(그룹별 세기 다름) + 최근 판 가중(반감기)으로 AdaGrad 학습.
"""
import math, random

def pair_key(a, b):
    return a + '|' + b if a < b else b + '|' + a


def features(A, B, first=0):
    """(키, 부호) 목록. A·B 는 최종 4명(또는 5명)."""
    f = []
    for a in A:
        f.append(('h:' + a, 1.0))
    for b in B:
        f.append(('h:' + b, -1.0))
    for T, sg in ((A, 1.0), (B, -1.0)):
        for i in range(len(T)):
            for j in range(i + 1, len(T)):
                f.append(('s:' + pair_key(T[i], T[j]), sg))
    for a in A:
        for b in B:
            if a == b:
                continue
            if a < b:
                f.append(('x:' + a + '>' + b, 1.0))
            else:
                f.append(('x:' + b + '>' + a, -1.0))
    if first:
        f.append(('f', float(first)))
    return f


def sigmoid(z):
    if z < -30:
        return 1e-13
    if z > 30:
        return 1 - 1e-13
    return 1.0 / (1.0 + math.exp(-z))


def predict(w, A, B, first=0):
    return sigmoid(sum(w.get(k, 0.0) * s for k, s in features(A, B, first)))


def fit(games, l2=None, epochs=25, lr=0.08, seed=7, min_count=None):
    """games: [(A, B, y(1=A승), first(+1/-1/0), weight)].
    min_count: 시너지·상성 키는 이 판수 이상 나온 것만 학습(나머지는 0)."""
    l2 = l2 or {'h': 2.0, 's': 6.0, 'x': 8.0, 'f': 0.1}
    min_count = min_count or {'s': 15, 'x': 15}
    cnt = {}
    data = []
    for A, B, y, first, wt in games:
        fs = features(A, B, first)
        for k, _ in fs:
            cnt[k] = cnt.get(k, 0) + 1
        data.append((fs, y, wt))
    keep = lambda k: k[0] in 'hf' or cnt[k] >= min_count[k[0]]
    data = [([(k, s) for k, s in fs if keep(k)], y, wt) for fs, y, wt in data]
    W = sum(wt for _, _, wt in data) or 1.0
    w, g2 = {}, {}
    rnd = random.Random(seed)
    order = list(range(len(data)))
    for ep in range(epochs):
        rnd.shuffle(order)
        for i in order:
            fs, y, wt = data[i]
            p = sigmoid(sum(w.get(k, 0.0) * s for k, s in fs))
            e = (p - y) * wt
            for k, s in fs:
                # 판 단위 규제: 전체 규제 l2/W 를 등장할 때마다 나눠서 적용
                g = e * s + l2[k[0]] * w.get(k, 0.0) * wt / W * len(data) / max(cnt[k], 1)
                g2[k] = g2.get(k, 1e-8) + g * g
                w[k] = w.get(k, 0.0) - lr * g / math.sqrt(g2[k])
    return {k: v for k, v in w.items() if abs(v) > 1e-4}, cnt


def fit_scale(w, games):
    """떼어 둔 판에서 logit 배율 a 를 고른다(P = σ(a·z)). 1보다 작으면 모델이 과신한다는 뜻."""
    zs = [(sum(w.get(k, 0.0) * s for k, s in features(A, B, first)), y) for A, B, y, first, _ in games]
    best = (1e9, 1.0)
    for i in range(10, 151, 5):
        a = i / 100
        ll = 0.0
        for z, y in zs:
            p = sigmoid(a * z)
            ll -= math.log(p if y else 1 - p)
        best = min(best, (ll, a))
    return best[1]


def brier(w, games, scale=1.0):
    tot = ws = ll = acc = 0.0
    for A, B, y, first, wt in games:
        p = sigmoid(scale * sum(w.get(k, 0.0) * s for k, s in features(A, B, first)))
        tot += (p - y) ** 2
        ll += -math.log(p if y else 1 - p)
        acc += (p > 0.5) == (y == 1)
        ws += 1
    return {'n': int(ws), 'brier': round(tot / ws, 4), 'logloss': round(ll / ws, 4), 'acc': round(acc / ws, 4)}
