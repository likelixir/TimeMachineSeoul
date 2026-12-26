"""Denoise inside each 18x18 light tile. RG channels are linear scalars."""
import numpy as np
import cv2
from PIL import Image
data=np.array(Image.open('.work/courtyard.png'))[:,:,:3].astype('f')
out=np.zeros_like(data)
for y in range(0,len(data),18):
    for x in range(0,len(data),18):
        t=data[y:y+18,x:x+18]
        # In occluded channels zero is valid. Don't sample from adjacent box faces.
        out[y:y+18,x:x+18]=cv2.GaussianBlur(t,(5,5),1.05)
Image.fromarray(out.astype('uint8')).save('public/assets/pbr/courtyard.webp',quality=92,method=6)
