import base64,subprocess as sp,sys
sp.run('npx esbuild src/main.js --bundle --minify --format=iife --target=es2020 --outfile=app.js --log-level=warning',shell=True,check=True)
b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
def mk(out,video,ty):
    s=open('page.html').read();f=b('f/package/files/alexandria-latin-wght-normal.woff2')
    s=s.replace('/*FONT*/',"@font-face{font-family:Alexandria;font-weight:100 900;src:url(data:font/woff2;base64,"+f+") format('woff2')}").replace('/*VIDEO*/',video).replace('/*TYPE*/',ty).replace('/*JS*/',open('app.js').read().replace('</script','<\\/script'));open(out,'w').write(s);print(out,len(s)//1024,'KB')
if __name__=='__main__':
    import os;mk('dev.html',b('t.webm') if os.path.exists('t.webm') else '','video/webm')
    if len(sys.argv)>1:mk('city-tour.html',b('ameen.mp4'),'video/mp4')
