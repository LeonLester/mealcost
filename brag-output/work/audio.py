import numpy as np, wave
SR = 44100; DUR = 21.0; N = int(SR * DUR); BEAT = 0.5
rng = np.random.default_rng(7)
def t_(d): return np.arange(int(SR * d)) / SR
def put(buf, start, sig, gain=1.0):
    i = int(start * SR); j = min(len(buf), i + len(sig))
    if i < len(buf): buf[i:j] += sig[:j - i] * gain
def env(n, a=0.004, d=0.2):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / d)
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def pluck(m, dur=0.5):
    t = t_(dur); f = hz(m)
    s = (np.sin(2*np.pi*f*t) + 0.35*np.sin(2*np.pi*2*f*t) * np.exp(-t*9) + 0.2*np.sin(2*np.pi*3*f*t) * np.exp(-t*14))
    return s * env(len(t), 0.003, 0.16)
def kick():
    t = t_(0.22); f = 45 + 95 * np.exp(-t * 30)
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t * 16)
def hat():
    n = rng.standard_normal(int(SR*0.05)); n = np.diff(n, prepend=0); return n * np.exp(-np.arange(len(n))/SR*70)
def pad(ms, dur):
    t = t_(dur); s = sum(np.sin(2*np.pi*hz(m)*t) + 0.3*np.sin(2*np.pi*hz(m)*1.004*t) for m in ms)
    a = np.minimum(1, t/0.5) * np.minimum(1, (dur - t)/0.5); return s * a
# key of C major, one chord per 2 s bar
bars = [([48, 60, 64, 67], 36, [60, 64, 67, 72]), ([45, 57, 60, 64], 33, [57, 60, 64, 69]), ([41, 53, 57, 60], 29, [53, 57, 60, 65]), ([43, 55, 59, 62], 31, [55, 59, 62, 67])]
music = np.zeros(N)
for b in range(int(DUR // 2) + 1):
    ch, bass, arp = bars[b % 4]; st = b * 2.0
    put(music, st, pad(ch, 2.0), 0.035)
    if st >= 1.0:
        for k in range(2):
            put(music, st + k * 1.0, np.sin(2*np.pi*hz(bass)*t_(0.45)) * env(int(SR*0.45), 0.01, 0.2), 0.30)
    if st >= 3.0 and st < 19.0:
        for k in range(8):
            note = arp[[0, 1, 2, 3, 2, 1, 2, 3][k]]
            put(music, st + k * 0.25, pluck(note, 0.5), 0.16)
for bt in range(int(DUR / BEAT)):
    t0 = bt * BEAT
    if 1.0 <= t0 < 19.5: put(music, t0, kick(), 0.55)
    if 3.0 <= t0 < 19.0: put(music, t0 + 0.25, hat(), 0.05)
# sfx, same key, on the same grid
sfx = np.zeros(N)
def tick(at, m=84, g=0.22): put(sfx, at, np.sin(2*np.pi*hz(m)*t_(0.09)) * env(int(SR*0.09), 0.001, 0.025), g)
for c in (3.0, 7.0, 11.0, 15.0, 18.0): tick(c)
pent = [72, 74, 76, 79, 81, 84, 88]
for i, at in enumerate((11.5, 12.0, 12.5, 13.0, 13.5, 14.0)): put(sfx, at, pluck(pent[i], 0.35), 0.16)
for at, m in ((1.8, 84), (4.2, 79), (4.9, 83), (5.6, 86), (8.0, 79), (8.9, 83), (9.8, 86), (16.0, 84), (16.5, 88)): put(sfx, at, pluck(m, 0.3), 0.13)
put(sfx, 0.15, pluck(72, 0.3), 0.10)
for i, m in enumerate((72, 76, 79, 84)): put(sfx, 18.0 + i * 0.03, pluck(m, 1.6), 0.13)
put(sfx, 19.5, pluck(84, 0.5), 0.15)
# shared space: a short, dark reverb on both
ir = rng.standard_normal(int(SR * 0.9)) * np.exp(-np.arange(int(SR * 0.9)) / SR * 5.5); ir[0] = 0
def verb(x, wet):
    n = len(x) + len(ir); y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[:len(x)]
    return x + wet * y / np.max(np.abs(y) + 1e-9) * np.max(np.abs(x))
mix = verb(music, 0.18) + verb(sfx, 0.30)
# gentle fades, soft limit, headroom
f_in = np.minimum(1, np.arange(N) / (SR * 0.4)); f_out = np.minimum(1, (N - np.arange(N)) / (SR * 1.6))
mix = np.tanh(mix * 1.1 * f_in * f_out)
mix = mix / np.max(np.abs(mix)) * 0.8
st = np.stack([mix, np.roll(mix, int(SR * 0.0004))], 1)
with wave.open('audio.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
print('peak', np.max(np.abs(st)), 'rms', np.sqrt(np.mean(st**2)))
