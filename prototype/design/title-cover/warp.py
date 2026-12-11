import numpy as np
from PIL import Image
src=[(70,84),(1436,134),(1352,1887),(49,1853)]
W,H=1350,1760
dst=[(0,0),(W,0),(W,H),(0,H)]
A=[];B=[]
for (x,y),(u,v) in zip(src,dst):
    A.append([u,v,1,0,0,0,-x*u,-x*v]);B.append(x)
    A.append([0,0,0,u,v,1,-y*u,-y*v]);B.append(y)
c=np.linalg.solve(np.array(A,float),np.array(B,float))
im=Image.open('src.jpg').convert('RGB')
out=im.transform((W,H),Image.PERSPECTIVE,tuple(c),Image.BICUBIC)
out.save('warp.png')
