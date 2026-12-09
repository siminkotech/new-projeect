# Génère og-image.jpg (1200x630). Utilise logo.png s'il est présent, sinon un nom en texte.
# Usage : python3 make-og.py
import os
from PIL import Image, ImageDraw, ImageFont
W,H=1200,630; NAVY=(10,46,115); BLUE=(46,168,255); WHITE=(255,255,255)
F='/usr/share/fonts/truetype/google-fonts/Poppins-%s.ttf'
f=lambda w,s: ImageFont.truetype(F%w,s)
bg=Image.new('RGB',(W,H),NAVY)
# dégradé léger
g=Image.new('RGB',(W,H)); d=ImageDraw.Draw(g)
for x in range(W):
    t=x/W; d.line([(x,0),(x,H)],fill=(int(10+10*t),int(46+30*t),int(115+30*t)))
bg=g
# photo à droite
hero=Image.open('img/hero-siminkotech.webp').convert('RGB')
ph,pw=H,int(H*4/3*0.82)
hero=hero.resize((int(H*4/3),H),Image.LANCZOS)
hero=hero.crop((hero.width-pw-40,0,hero.width-40,H))
mask=Image.new('L',hero.size,255); md=ImageDraw.Draw(mask)
for x in range(160): md.line([(x,0),(x,H)],fill=int(255*x/160))
bg.paste(hero,(W-hero.width,0),mask)
d=ImageDraw.Draw(bg)
d.rectangle([0,0,10,H],fill=BLUE)
x0=70
if os.path.exists('logo.png'):
    lg=Image.open('logo.png').convert('RGBA'); lg.thumbnail((360,140))
    plate=Image.new('RGBA',(lg.width+40,lg.height+30),(255,255,255,255))
    plate.paste(lg,(20,15),lg); bg.paste(plate.convert('RGB'),(x0,60)); top=60+plate.height+40
else:
    d.text((x0,70),'Siminkotech',font=f('Bold',54),fill=WHITE)
    d.rectangle([x0,142,x0+90,148],fill=BLUE); top=190
for i,l in enumerate(['Votre présence digitale,','en ligne en 5 jours max']):
    d.text((x0,top+i*66),l,font=f('Bold',50),fill=WHITE)
y=top+2*66+24
d.text((x0,y),'Sites web • Boutiques en ligne',font=f('Medium',27),fill=(200,228,255))
d.text((x0,y+40),'Réseaux sociaux • Publicité',font=f('Medium',27),fill=(200,228,255))
d.rounded_rectangle([x0,H-110,x0+385,H-50],radius=30,fill=BLUE)
d.text((x0+28,H-100),'Devis gratuit • WhatsApp',font=f('Bold',25),fill=NAVY)
bg.save('og-image.jpg',quality=88,optimize=True,progressive=True)
print('og-image.jpg', os.path.getsize('og-image.jpg')//1024,'Ko', 'logo réel' if os.path.exists('logo.png') else 'sans logo (texte)')
