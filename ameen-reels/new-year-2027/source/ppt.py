import numpy as np
from PIL import Image
from pptx import Presentation
from pptx.util import Inches
W,H=1920,1080;y,x=np.mgrid[0:H,0:W].astype(float);t=(y/H)[...,None]
a,b,c=(np.array(v,float) for v in((5,15,40),(10,29,73),(36,52,107)))
bg=np.where(t<.62,a+(b-a)*t/.62,b+(c-b)*(t-.62)/.38)
r=np.hypot((x-W/2)/1500,(y-H-60)/420);g=(np.clip(1-r,0,1)**1.6*.6)[...,None];bg=bg*(1-g)+np.array((255,170,92.))*g
Image.fromarray(np.clip(bg+np.random.default_rng(0).normal(0,.7,bg.shape),0,255).astype('u1')).save('pp/bg.jpg',quality=92)
p=Presentation();p.slide_width,p.slide_height=Inches(13.333),Inches(7.5)
p.core_properties.title='A Message for 2027';p.core_properties.author='UR ISA Group'
s=p.slides.add_slide(p.slide_layouts[6]);b=s.shapes.add_picture('pp/bg.jpg',0,0,p.slide_width,p.slide_height);b.name='Background'
h=p.slide_height;w=int(h*9/16);m=s.shapes.add_movie('pp/v.mp4',(p.slide_width-w)//2,0,w,h,poster_frame_image='pp/poster.jpg',mime_type='video/mp4');m.name='A Message for 2027 video'
m._element.nvPicPr.cNvPr.set('descr','Ameen gives a New Year 2027 cybersecurity message to staff, with his team behind him')
p.save('pp/Ameen-A-Message-for-2027.pptx')
