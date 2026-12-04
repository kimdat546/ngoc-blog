#!/usr/bin/env python3
"""Composite the old snow range (range-old.png) into the Pangong snow day/night
backgrounds: ochre foothills, lake and below stay from bg-pangong-snow-day/-night;
above them the old range (shifted up DY px) under a clean fitted cobalt sky (day)
or the painted star sky (night, Reinhard-graded moonlit snow).
Writes bg-range-day.png, bg-range-night.png, bg-range-sky.png (sky mask) into
.local/assets-src/ladakh/. Run from the repo root with the hero venv python."""
import importlib.util
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy import ndimage as ndi
ROOT=Path(__file__).resolve().parent.parent
spec=importlib.util.spec_from_file_location("h",ROOT/"scripts/hero-assets.py");H=importlib.util.module_from_spec(spec);spec.loader.exec_module(H)
H.SRC=Path(sys.argv[sys.argv.index("--src")+1]) if "--src" in sys.argv else ROOT/".local/assets-src/ladakh"
day=H.inpaint_wm(H.load("bg-pangong-snow-day")).astype(np.float32)
rng=H.inpaint_wm(H.load("range-old")).astype(np.float32)
hsv=lambda im: cv2.cvtColor(im.clip(0,255).astype(np.uint8),cv2.COLOR_RGB2HSV).astype(np.float32)
# foothill line in day: first ochre row per column
h=hsv(day); och=(h[...,0]>=5)&(h[...,0]<=25)&(h[...,1]>50)
och=ndi.binary_opening(och,iterations=3)
Hh,W=och.shape
foot=np.array([np.argmax(och[:,x]) if och[:,x].any() else Hh for x in range(W)])
# range ridge in old: sky = saturated blue OR cloud(white low sat) above; ridge = first row where next 60 rows non-sky
g=hsv(rng); sky=((g[...,0]>95)&(g[...,0]<125)&(g[...,1]>110))
nons=~sky; nons[:500]=False
cs=np.cumsum(nons[::-1],0)[::-1]
run=np.vstack([cs[:-60]-cs[60:],np.zeros((60,W))])
ridge=np.array([np.argmax(run[:,x]>=58) for x in range(W)])
DY=300
lakeb=(h[...,0]>95)&(h[...,0]<125)&(h[...,1]>120)&(h[...,2]<215); lakeb[:900]=False
lakeb=ndi.binary_opening(lakeb,iterations=3)
ltop=np.array([np.argmax(lakeb[:,x]) if lakeb[:,x].any() else Hh for x in range(W)])-18
foot=np.minimum(foot,ltop).astype(np.float32)
foot=ndi.median_filter(foot,9)
fm=ndi.median_filter(foot,61); foot=np.where(np.abs(foot-fm)>25,fm,foot)
ridge=ndi.median_filter(ridge,5).astype(np.float32)
for k in (81,31):
    rm=ndi.median_filter(ridge,k); ridge=np.where(np.abs(ridge-rm)>30,rm,ridge)
# sky gradient from old sky (exclude clouds: sat>140)
cl=sky&(g[...,1]>150)
ys=np.arange(Hh); rows=[];yy=[]
for y in range(0,900,4):
    s=cl[y]; s[:]=s & (ys[y]<ridge-30)
    if s.sum()>200: rows.append(np.median(rng[y][s],0)); yy.append(y)
rows=np.array(rows); yy=np.array(yy)
cf=[np.polyfit(yy,rows[:,c],3) for c in range(3)]
rn=ridge-DY
yo=np.arange(Hh)[:,None]*np.ones((1,W))
yold=np.clip(yo*np.median(ridge)/np.median(rn),0,Hh)
grad=np.dstack([np.polyval(cf[c],yold) for c in range(3)])
grad+=np.random.default_rng(1).uniform(-.6,.6,grad.shape)
sh=np.zeros_like(rng); sh[:Hh-DY]=rng[DY:]; sh[Hh-DY:]=rng[-1]
gold=np.dstack([np.polyval(cf[c],np.arange(Hh)[:,None]*np.ones((1,W))) for c in range(3)])
dist=np.sqrt(((rng-gold)**2).sum(-1))
mt=(dist>38)&(np.arange(Hh)[:,None]>=ridge[None,:]-20)
mt[:880,2200:]=False; mt[:957,2490:2600]=False; mt[:845,1760:2230]=False
mt=ndi.binary_opening(mt,iterations=2); mt[-5:]=True
lab,_=ndi.label(mt); mt=lab==lab[-1,W//2]; mt=ndi.binary_fill_holes(mt)
mt=np.cumsum(mt,0)>0
t=np.argmax(mt,0); xa,xb=2470,2610
line=np.interp(np.arange(xa,xb),[xa,xb],[t[xa],t[xb]])
band=np.zeros((Hh,W),np.uint8)
for i,x in enumerate(range(xa,xb)):
    mt[:,x]=np.arange(Hh)>=line[i]; band[int(line[i])-2:980,x]=255
rng=cv2.inpaint(rng.clip(0,255).astype(np.uint8),band,9,cv2.INPAINT_TELEA).astype(np.float32)
msh=np.zeros_like(mt); msh[:Hh-DY]=mt[DY:]; msh[Hh-DY:]=True
mm=msh.astype(np.float32); mm=cv2.GaussianBlur(mm,(0,0),1.2)[...,None]
out=grad*(1-mm)+sh*mm
oc=ndi.binary_closing(och,structure=np.ones((31,31)),iterations=1)
oc=ndi.binary_opening(oc,iterations=4)
fr=(np.cumsum(oc,0)>0)|(yo>=ltop[None,:]+18)
fr=cv2.GaussianBlur(fr.astype(np.float32),(0,0),2.5)>0.5
ft=np.argmax(fr,0).astype(np.float32)
f2=ft.copy()
for k in range(1,400):
    f2[:-k]=np.minimum(f2[:-k],ft[k:]+0.75*k); f2[k:]=np.minimum(f2[k:],ft[:-k]+0.75*k)
ft=f2; fr=yo>=ft[None,:]
d=np.where(fr,0,yo-ft[None,:]-0.5)
d=np.where(fr, 1.0, d)
haze=(0.38*np.exp(-np.clip(-d,0,None)/70)*(d<0))[...,None]
out=out*(1-haze)+np.array([205,218,236])*haze
wf=cv2.GaussianBlur(fr.astype(np.float32),(0,0),2.0)[...,None]
out=out*(1-wf)+day*wf
night=H.inpaint_wm(H.load("bg-pangong-snow-night")).astype(np.float32)
hb=(h[...,0]>95)&(h[...,0]<125)&(h[...,1]>90)
lab2,_=ndi.label(ndi.binary_opening(hb,iterations=2)); top=set(np.unique(lab2[2]))-{0}
osky=ndi.binary_fill_holes(np.isin(lab2,list(top)))
nv=night.max(-1)<120
lab3,_=ndi.label(ndi.binary_opening(nv,iterations=1)); nsk=lab3==lab3[3,W//2]
nsk=ndi.binary_fill_holes(nsk)
osky=osky&nsk
osky=ndi.binary_erosion(np.cumprod(osky|(np.arange(Hh)[:,None]<6),0).astype(bool),iterations=6)
# far snow region in old images: not sky, above foothills
far=(~ndi.binary_dilation(osky,iterations=8))&(~fr)&(yo<900)
# Reinhard transfer day-snow -> night-snow (stats of the old far range)
src_s=day[far]; dst_s=night[far]
rm=(mm[...,0]>0.5)&(~fr)
rn_=sh.copy()
mu_s,sd_s=src_s.mean(0),src_s.std(0); mu_d,sd_d=dst_s.mean(0),dst_s.std(0)
rn_=(sh-mu_s)/sd_s*sd_d+mu_d
w_=np.clip((rn_[...,0]-rn_[...,2])/40,0,1)[...,None]*0.7
rn_=rn_*(1-w_)+(rn_.mean(-1,keepdims=True)*np.array([0.88,0.95,1.12]))*w_
rn_=rn_*np.array([0.93,0.97,1.08])
# night sky: old night sky where it was sky, else stars copied from DY px higher, row-mean corrected
rowm=np.array([night[y][osky[y]].mean(0) if osky[y].sum()>100 else [np.nan]*3 for y in range(Hh)])
ok=~np.isnan(rowm[:,0]); yk=np.where(ok)[0]
cfn=[np.polyfit(yk,rowm[ok,c],2) for c in range(3)]
prof=np.stack([np.polyval(cfn[c],np.arange(Hh)) for c in range(3)],1)
ylast=yk.max()
K=300
nblur=cv2.GaussianBlur(night,(0,0),5)
fm_=osky[:,30:-30].mean(1); fm_[:40]=1; Ya=int(np.argmax(fm_<0.97))-30; print('Ya',Ya)
syn=np.zeros_like(night)
for y in range(Hh):
    ys_=y if y<Ya else Ya-K+((y-Ya)%K)
    syn[y]=prof[min(y,ylast+60)]+np.clip(night[ys_]-nblur[ys_],0,None)*0.9
# low-frequency of the old sky above Ya, profile below, blended over 150 rows
bl=np.clip((np.arange(Hh)-(Ya-150))/150,0,1)[:,None,None]
skyn=night*(1-bl)+syn*bl
outn=skyn*(1-mm)+rn_*mm
hz=((np.array([205,218,236])-mu_s)/sd_s*sd_d+mu_d)
outn=outn*(1-haze)+hz*haze
outn=outn*(1-wf)+night*wf
O=H.SRC
from PIL import Image
Image.fromarray(np.clip(out,0,255).astype(np.uint8)).save(O/"bg-range-day.png")
Image.fromarray(np.clip(outn,0,255).astype(np.uint8)).save(O/"bg-range-night.png")
Image.fromarray(((~msh)*255).astype(np.uint8)).save(O/"bg-range-sky.png")
print("wrote", O)
