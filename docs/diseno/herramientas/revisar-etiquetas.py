import sys
from html.parser import HTMLParser
src=open(sys.argv[1],encoding='utf-8').read()
body=src[src.index('<x-dc>'):src.index('</x-dc>')+7]
voids={'br','img','input','meta','link','hr','source','path','circle','rect','line','stop','feturbulence','fegaussianblur','text'}
class P(HTMLParser):
  def __init__(s): super().__init__(); s.st=[]; s.bad=0
  def handle_starttag(s,t,a):
    names=[k for k,_ in a]
    if len(names)!=len(set(names)): print('dup attr',t,s.getpos())
    if t not in voids: s.st.append((t,s.getpos()[0]))
  def handle_endtag(s,t):
    if t in voids: return
    if not s.st or s.st[-1][0]!=t: s.bad+=1; print('mismatch',t,s.getpos(),s.st[-2:]); return
    s.st.pop()
p=P(); p.feed(body); print(sys.argv[1].split('/')[-1],'bad',p.bad,'open',p.st)
