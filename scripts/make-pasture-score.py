#!/usr/bin/env python3
"""Render the game's original looping score; no external sound samples."""
import math, pathlib, tempfile, subprocess, wave
import numpy as np
ROOT=pathlib.Path(__file__).resolve().parent.parent
FS=24000; BPM=80; BEAT=60/BPM; DURATION=8*4*BEAT
N=round(FS*DURATION)
rng=np.random.default_rng(728)
def hz(midi): return 440*2**((midi-69)/12)
def envelope(t,attack,decay,length):
    return np.minimum(1,t/attack)*np.exp(-t/decay)*np.minimum(1,np.maximum(0,(length-t)/.06))
def note(out,beat,midi,amp,kind='pluck',length=.85):
    length=min(length,DURATION-beat*BEAT)
    if length<=0:return
    t=np.arange(round(length*FS))/FS
    f=hz(midi); p=2*np.pi*f*t
    if kind=='pluck':
        # Warm tuned wood/string pluck, rich at the attack, softer in the tail.
        w=np.sin(p)+.36*np.sin(2.001*p)*np.exp(-t/.16)+.18*np.sin(3.003*p)*np.exp(-t/.09)+.06*np.sin(4.02*p)*np.exp(-t/.052)
        w*=envelope(t,.009,.30,length)
    elif kind=='bass':
        w=(np.sin(p)+.19*np.sin(2*p))*envelope(t,.027,.44,length)
    elif kind=='pad':
        w=(np.sin(p+.12*np.sin(2*np.pi*.45*t))+.25*np.sin(2*p))*np.sin(np.pi*np.clip(t/length,0,1))**1.5
    else:
        w=np.sin(p)+.25*np.sin(2.02*p);w*=envelope(t,.013,.15,length)
    start=round(beat*BEAT*FS)
    end=min(N,start+len(w));out[start:end]+=amp*w[:end-start]
def bird(out,beat,frequency):
    t=np.arange(round(.24*FS))/FS; p=2*np.pi*(frequency*t+560*t*t+13*np.sin(21*t)*t)
    wave=np.sin(p)*(.5+.5*np.sin(np.pi*np.minimum(t/.24,1)))**2*np.sin(np.pi*t/.24)**4
    s=round(beat*BEAT*FS);out[s:s+len(t)]+=.011*wave
def make(tension):
    out=np.zeros(N,np.float64)
    # G6 / Em7 / Cmaj7 / Dsus: quiet and consistent with the G-B-D home cue.
    chords=[(43,55,59,62,64),(40,52,55,59,62),(48,55,59,60,64),(50,57,62,67,69),
            (43,55,59,62,64),(40,52,55,59,62),(48,55,59,60,64),(50,55,57,62,67)]
    # Subtle, slow band-limited breeze. A periodic envelope avoids raw white noise.
    white=rng.standard_normal(N)
    hp=np.diff(white,prepend=white[-1]); kernel=np.hanning(81);kernel/=kernel.sum()
    airy=np.convolve(white,kernel,mode='same')
    out+=.018*airy*(.7+.3*np.sin(2*np.pi*np.arange(N)/N*3))
    melody=[[(0,67),(1.5,71),(2.75,74)],[(.5,76),(2,74),(3,71)],[(0,69),(1.5,67),(3,71)],[(.75,74),(2.25,69)],
            [(0,67),(1,71),(2.5,74)],[(.5,76),(2,71),(3.25,69)],[(0,67),(1.5,64),(3,69)],[(.75,74),(2.75,67)]]
    for bar,ch in enumerate(chords):
        at=bar*4
        if not tension:
            note(out,at,ch[0],.040,'bass',1.16)
            note(out,at+2,ch[0]+7,.022,'bass',.95)
            for i,j in enumerate([1,3,2,4]):
                note(out,at+.28+i*.92,ch[j],.044 if i<2 else .032,'pluck',1.03)
            for dt,mid in melody[bar]:
                note(out,at+dt,mid,.057,'pluck',.92)
            for j in (1,2,3):
                note(out,at+.10,ch[j],.009,'pad',2.75)
        else:
            # Restrained low ostinato, not alarms: tense bed stays below cues.
            for i in range(8):
                mid=ch[0]+(0 if i%4<2 else 12)
                note(out,at+i*.5,mid,.043 if i in (0,4) else .024,'bass',.30)
            for i,j in enumerate([1,3,2,3]):
                note(out,at+.40+i*.88,ch[j],.034,'muted',.55)
            for j in (1,2,3): note(out,at+.10,ch[j],.013,'pad',2.65)
            if bar in (1,3,5,7):
                note(out,at+2.5,ch[4],.023,'muted',.64)
    if not tension:
        for beat,f in [(2.9,1510),(3.28,1700),(18.3,1480),(18.62,1660),(26.1,1530)]:
            bird(out,beat,f)
    # Modest echo, never additional live oscillator nodes; seamless-ish loop after fade.
    dry=out.copy()
    for seconds,amount in [(0.112,.17),(.238,.105),(.371,.055)]:
        i=round(seconds*FS);out[i:]+=amount*dry[:-i]
    fade=round(.045*FS);out[:fade]*=np.linspace(0,1,fade);out[-fade:]*=np.linspace(1,0,fade)
    peak=max(np.max(np.abs(out)),.001)
    out*=.50/peak
    return np.clip(out,-.98,.98)
for tension,name in [(False,'pasture'),(True,'pursuit')]:
    data=make(tension)
    print(name,len(data)/FS, 'peak',float(np.max(np.abs(data))),'RMS',float(np.sqrt(np.mean(data**2))))
    with tempfile.TemporaryDirectory() as d:
        file=pathlib.Path(d)/'bed.wav'
        with wave.open(str(file),'wb') as w:
            w.setnchannels(1);w.setsampwidth(2);w.setframerate(FS);w.writeframes((data*32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(file),'-c:a','libmp3lame','-b:a','32k','-map_metadata','-1',str(ROOT/'assets'/'audio'/f'{name}.mp3')],check=True)
