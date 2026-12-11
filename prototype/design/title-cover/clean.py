import numpy as np, cv2
from scipy import ndimage as ndi
im=cv2.imread('warp.png');H,W=im.shape[:2]
def redmask(img):
    b,g,r=[img[...,i].astype(np.int16) for i in range(3)]
    return (r-g)>60
def grainify(img,mask,seed=1,amt=5):
    rng=np.random.default_rng(seed);n=cv2.GaussianBlur(rng.normal(0,amt,(H,W)).astype(np.float32),(0,0),0.8)
    mf=cv2.GaussianBlur(mask.astype(np.float32)/255,(0,0),1.2)
    return np.clip(img.astype(np.float32)+(n*mf)[...,None],0,255).astype(np.uint8)
def inp(img,mask,r=7):
    out=cv2.inpaint(img,mask,r,cv2.INPAINT_TELEA);return grainify(out,mask)
R=redmask(im)
# watermark: explicit boxes, non-red pixels inside
wm=np.zeros((H,W),np.uint8)
for (x0,y0,x1,y1) in [(1283,1640,W,1702),(1020,1708,W,H)]:
    wm[y0:y1,x0:x1]=np.where(R[y0:y1,x0:x1],0,255)
# bottom-right corner beyond cover edge? keep edge pixels
wm=cv2.dilate(wm,np.ones((5,5),np.uint8))
o=inp(im,wm)
cv2.imwrite('cover_orig.png',o)
# clean: holes inside red regions = printed white text
R2=redmask(o)
holes=np.zeros((H,W),bool)
for (x0,y0,x1,y1) in [(20,30,620,345),(0,1500,W,H)]:
    sub=R2[y0:y1,x0:x1];f=ndi.binary_fill_holes(sub);holes[y0:y1,x0:x1]=f&~sub
lab,n=ndi.label(holes);sizes=ndi.sum(holes,lab,range(1,n+1))
m=(holes).astype(np.uint8)*255
m=cv2.dilate(m,np.ones((7,7),np.uint8))
cv2.imwrite('mask.png',m)
c=inp(o,m,9)
cv2.imwrite('cover_clean.png',c)
